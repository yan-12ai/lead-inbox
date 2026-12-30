import { describe, expect, it } from "vitest";
import { buildAlert } from "@/lib/alerts";
import { parseResult } from "@/lib/model";
import type { Lead } from "@/db/schema";

const good = { score: 81.6, reasons: ["Wants a quote"], reply: "Hi" };

describe("parseResult", () => {
  it("reads plain JSON and JSON inside a code block", () => {
    expect(parseResult(JSON.stringify(good)).score).toBe(82);
    expect(parseResult("```json\n" + JSON.stringify(good) + "\n```").reply).toBe("Hi");
  });

  it("rejects answers with the wrong shape", () => {
    expect(() => parseResult("Sure! The score is 80")).toThrow();
    expect(() => parseResult(JSON.stringify({ ...good, score: 500 }))).toThrow();
    expect(() => parseResult(JSON.stringify({ ...good, reply: " " }))).toThrow();
    expect(() => parseResult(JSON.stringify({ ...good, reasons: [] }))).toThrow();
  });
});

describe("buildAlert", () => {
  const lead = { id: 7, name: "<!channel>", company: null, score: 90, reasons: ["Urgent"] } as unknown as Lead;

  it("escapes names for Slack", () => {
    const alert = buildAlert(lead, "https://hooks.slack.com/x", "https://app.example");
    expect(alert.text).toContain("&lt;!channel&gt;");
    expect(alert.text).toContain("https://app.example/leads/7");
  });

  it("uses Discord's format and turns off mentions", () => {
    const alert = buildAlert(lead, "https://discord.com/api/webhooks/x", "https://app.example");
    expect(alert.content).toContain("score 90");
    expect(alert.allowed_mentions).toEqual({ parse: [] });
  });
});
