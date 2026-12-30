import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, pool } from "@/db";
import { leads } from "@/db/schema";
import type { Settings } from "@/lib/config";
import { countLeads, createLead, getLead, listLeads, processLead, updateLead } from "@/lib/leads";
import { leadSchema } from "@/lib/validation";

const rulesOnly: Settings = { businessName: "Gym", model: null, alertUrl: null, appUrl: "http://app.test" };
const withModel: Settings = {
  ...rulesOnly,
  model: { baseUrl: "http://model.test/v1/", apiKey: "k", model: "m", businessName: "Gym", businessDescription: "" },
  alertUrl: "http://alerts.test/hook",
};

const input = (changes = {}) =>
  leadSchema.parse({ externalId: "a1", name: "Asha", email: "Asha@Example.com", message: "Hello", ...changes });

const modelAnswer = (score: number) =>
  Response.json({ choices: [{ message: { content: JSON.stringify({ score, reasons: ["Clear need"], reply: "Hi Asha" }) } }] });

const fetchMock = vi.fn<typeof fetch>();
const alertCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).startsWith("http://alerts.test"));

beforeAll(() => migrate(drizzle(pool), { migrationsFolder: "./drizzle" }));
afterAll(() => pool.end());
beforeEach(async () => {
  await pool.query("truncate leads restart identity cascade");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("createLead", () => {
  it("saves the same externalId only once", async () => {
    const first = await createLead(input());
    const second = await createLead(input({ name: "Changed" }));
    expect(second).toEqual({ id: first.id, duplicate: true });
    expect((await countLeads()).all).toBe(1);
  });

  it("allows many leads without an externalId", async () => {
    await createLead(input({ externalId: "" }));
    await createLead(input({ externalId: "" }));
    expect((await countLeads()).all).toBe(2);
  });
});

describe("processLead", () => {
  it("uses the rules when no model is set up", async () => {
    const { id } = await createLead(input());
    await processLead(id, rulesOnly);
    const { lead } = (await getLead(id))!;
    expect(lead).toMatchObject({ status: "ready", scoredBy: "rules" });
    expect(lead.draftReply).toContain("Hi Asha");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saves the model's answer and alerts once for a hot lead", async () => {
    fetchMock.mockImplementation(async (url) => (String(url).includes("model.test") ? modelAnswer(90) : new Response("ok")));
    const { id } = await createLead(input());
    await processLead(id, withModel);
    await processLead(id, withModel); // scored again, must not alert again

    const { lead } = (await getLead(id))!;
    expect(lead).toMatchObject({ status: "ready", score: 90, scoredBy: "model", draftReply: "Hi Asha" });
    expect(lead.alertedAt).not.toBeNull();
    expect(alertCalls()).toHaveLength(1);
    expect(fetchMock.mock.calls[0][0]).toBe("http://model.test/v1/chat/completions");
  });

  it("does not alert for a lead that isn't hot", async () => {
    fetchMock.mockImplementation(async () => modelAnswer(50));
    const { id } = await createLead(input());
    await processLead(id, withModel);
    expect(alertCalls()).toHaveLength(0);
  });

  it("falls back to the rules when the model fails", async () => {
    fetchMock.mockImplementation(async () => new Response("busy", { status: 503 }));
    const { id } = await createLead(input());
    await processLead(id, withModel);
    const { lead, events } = (await getLead(id))!;
    expect(lead).toMatchObject({ status: "ready", scoredBy: "rules" });
    expect(events.map((e) => e.message)).toContain("Language model failed, used the built-in rules instead");
  });

  it("keeps the lead ready when only the alert fails", async () => {
    fetchMock.mockImplementation(async (url) =>
      String(url).includes("model.test") ? modelAnswer(90) : new Response("no", { status: 500 }),
    );
    const { id } = await createLead(input());
    await processLead(id, withModel);
    const { lead, events } = (await getLead(id))!;
    expect(lead).toMatchObject({ status: "ready", alertedAt: null });
    expect(events.at(-1)?.message).toBe("Alert could not be sent");
  });

  it("lets only one of two requests process a lead", async () => {
    fetchMock.mockImplementation(async (url) => {
      await new Promise((r) => setTimeout(r, 100));
      return String(url).includes("model.test") ? modelAnswer(90) : new Response("ok");
    });
    const { id } = await createLead(input());
    const results = await Promise.all([processLead(id, withModel), processLead(id, withModel)]);
    expect(results.sort()).toEqual([false, true]);
    expect(alertCalls()).toHaveLength(1);
  });

  it("picks up a lead that got stuck, but not one that just started", async () => {
    const { id } = await createLead(input());
    await db.update(leads).set({ status: "processing", updatedAt: new Date() }).where(eq(leads.id, id));
    expect(await processLead(id, rulesOnly)).toBe(false);
    await db.update(leads).set({ updatedAt: new Date(Date.now() - 3 * 60_000) }).where(eq(leads.id, id));
    expect(await processLead(id, rulesOnly)).toBe(true);
  });
});

describe("listLeads", () => {
  it("filters by score and searches special characters as plain text", async () => {
    const a = await createLead(input({ externalId: "1", message: "100% sure" }));
    const b = await createLead(input({ externalId: "2", message: "100 people" }));
    await db.update(leads).set({ score: 80 }).where(eq(leads.id, a.id));
    await db.update(leads).set({ score: 50 }).where(eq(leads.id, b.id));

    const ids = async (filter: object) => (await listLeads({ page: 1, ...filter })).items.map((l) => l.id);
    expect(await ids({})).toEqual([b.id, a.id]);
    expect(await ids({ temp: "hot" })).toEqual([a.id]);
    expect(await ids({ temp: "warm" })).toEqual([b.id]);
    expect(await ids({ q: "100%" })).toEqual([a.id]);
    expect(await countLeads()).toEqual({ all: 2, hot: 1, warm: 1, cold: 0 });
  });
});

describe("updateLead", () => {
  it("only changes leads that have been scored", async () => {
    const { id } = await createLead(input());
    expect(await updateLead(id, { status: "replied" })).toBeNull();
    await processLead(id, rulesOnly);
    expect(await updateLead(id, { draftReply: "Edited", status: "replied" })).toMatchObject({ draftReply: "Edited", status: "replied" });
    // A replied lead is finished, so it can't be scored again by mistake
    expect(await processLead(id, rulesOnly)).toBe(false);
  });
});
