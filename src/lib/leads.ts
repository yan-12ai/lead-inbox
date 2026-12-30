import { and, count, desc, eq, gte, ilike, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { leadEvents, leads, type Lead } from "@/db/schema";
import { sendAlert } from "./alerts";
import { getSettings, type Settings } from "./config";
import { scoreWithModel } from "./model";
import { HOT_SCORE, WARM_SCORE, scoreWithRules, type LeadResult, type Temperature } from "./scoring";
import type { LeadInput } from "./validation";

export const PAGE_SIZE = 20;

export async function addEvent(leadId: number, message: string) {
  await db.insert(leadEvents).values({ leadId, message });
}

/** Saves a lead. If the sender already sent this externalId, returns the saved one instead. */
export async function createLead(input: LeadInput): Promise<{ id: number; duplicate: boolean }> {
  const [created] = await db
    .insert(leads)
    .values(input)
    .onConflictDoNothing({ target: leads.externalId })
    .returning({ id: leads.id });

  if (created) {
    await addEvent(created.id, `Received from ${input.source ?? "website"}`);
    return { id: created.id, duplicate: false };
  }

  const [existing] = await db
    .select({ id: leads.id })
    .from(leads)
    .where(eq(leads.externalId, input.externalId!));
  return { id: existing.id, duplicate: true };
}

/**
 * Marks the lead as "processing" and returns it, or returns null if another request has it.
 * It is one UPDATE, so two requests can't both win. A lead stuck for 2 minutes
 * (for example the server restarted halfway) can be picked up again.
 */
async function claimLead(id: number): Promise<Lead | null> {
  const [lead] = await db
    .update(leads)
    .set({ status: "processing", updatedAt: new Date() })
    .where(
      and(
        eq(leads.id, id),
        or(
          sql`${leads.status} in ('new', 'ready', 'failed')`,
          and(eq(leads.status, "processing"), lt(leads.updatedAt, new Date(Date.now() - 2 * 60_000))),
        ),
      ),
    )
    .returning();
  return lead ?? null;
}

async function scoreLead(lead: Lead, settings: Settings): Promise<LeadResult & { scoredBy: "model" | "rules" }> {
  // Only send what is needed for scoring, not ids or dates
  const { name, email, phone, company, source, message } = lead;
  const details = { name, email, phone, company, source, message };

  if (settings.model) {
    try {
      return { ...(await scoreWithModel(details, settings.model)), scoredBy: "model" };
    } catch (err) {
      console.error(`Lead ${lead.id}: model failed, using rules`, err);
      await addEvent(lead.id, "Language model failed, used the built-in rules instead");
    }
  }
  return { ...scoreWithRules(details, settings.businessName), scoredBy: "rules" };
}

async function alertIfHot(lead: Lead, settings: Settings) {
  if (!settings.alertUrl || lead.alertedAt || (lead.score ?? 0) < HOT_SCORE) return;
  try {
    await sendAlert(lead, settings.alertUrl, settings.appUrl);
    await db.update(leads).set({ alertedAt: new Date() }).where(and(eq(leads.id, lead.id), isNull(leads.alertedAt)));
    await addEvent(lead.id, "Alert sent to the team");
  } catch (err) {
    // The lead itself is fine, so a failed alert is only noted
    console.error(`Lead ${lead.id}: alert failed`, err);
    await addEvent(lead.id, "Alert could not be sent");
  }
}

/** Scores the lead, drafts a reply and sends an alert if it's hot. Returns false if it was already taken. */
export async function processLead(id: number, settings: Settings = getSettings()): Promise<boolean> {
  const lead = await claimLead(id);
  if (!lead) return false;

  try {
    const { score, reasons, reply, scoredBy } = await scoreLead(lead, settings);
    const [saved] = await db
      .update(leads)
      .set({ score, reasons, scoredBy, draftReply: reply, status: "ready", updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    await addEvent(id, `Scored ${score} and drafted a reply`);
    await alertIfHot(saved, settings);
    return true;
  } catch (err) {
    await db.update(leads).set({ status: "failed", updatedAt: new Date() }).where(eq(leads.id, id));
    throw err;
  }
}

function temperatureFilter(temp: Temperature): SQL | undefined {
  if (temp === "hot") return gte(leads.score, HOT_SCORE);
  if (temp === "warm") return and(gte(leads.score, WARM_SCORE), lt(leads.score, HOT_SCORE));
  return lt(leads.score, WARM_SCORE);
}

export async function listLeads(filter: { temp?: Temperature; q?: string; page: number }) {
  // Escape % and _ so they are searched as normal characters
  const pattern = filter.q ? `%${filter.q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const where = and(
    filter.temp ? temperatureFilter(filter.temp) : undefined,
    pattern
      ? or(ilike(leads.name, pattern), ilike(leads.email, pattern), ilike(leads.company, pattern), ilike(leads.message, pattern))
      : undefined,
  );

  const [items, [{ total }]] = await Promise.all([
    db
      .select()
      .from(leads)
      .where(where)
      .orderBy(desc(leads.createdAt), desc(leads.id))
      .limit(PAGE_SIZE)
      .offset((filter.page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(leads).where(where),
  ]);
  return { items, total };
}

export async function countLeads() {
  const [row] = await db
    .select({
      all: count(),
      hot: sql<number>`count(*) filter (where ${leads.score} >= ${HOT_SCORE})`.mapWith(Number),
      warm: sql<number>`count(*) filter (where ${leads.score} >= ${WARM_SCORE} and ${leads.score} < ${HOT_SCORE})`.mapWith(Number),
      cold: sql<number>`count(*) filter (where ${leads.score} < ${WARM_SCORE})`.mapWith(Number),
    })
    .from(leads);
  return row;
}

export async function getLead(id: number) {
  const [lead] = await db.select().from(leads).where(eq(leads.id, id));
  if (!lead) return null;
  const events = await db.select().from(leadEvents).where(eq(leadEvents.leadId, id)).orderBy(leadEvents.id);
  return { lead, events };
}

/** Saves an edited reply or marks the lead as replied. Not allowed while it is being processed. */
export async function updateLead(id: number, changes: { draftReply?: string; status?: "ready" | "replied" }) {
  const [lead] = await db
    .update(leads)
    .set({ ...changes, updatedAt: new Date() })
    .where(and(eq(leads.id, id), sql`${leads.status} in ('ready', 'replied')`))
    .returning();
  if (!lead) return null;
  if (changes.draftReply) await addEvent(id, "Reply edited");
  if (changes.status) await addEvent(id, changes.status === "replied" ? "Marked as replied" : "Reopened");
  return lead;
}
