import { index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const leadStatus = pgEnum("lead_status", ["new", "processing", "ready", "replied", "failed"]);

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    // The sender's own id for the lead. Unique, so a repeated delivery is not saved twice.
    externalId: text("external_id").unique(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    company: text("company"),
    source: text("source").notNull().default("website"),
    message: text("message").notNull(),
    status: leadStatus("status").notNull().default("new"),
    score: integer("score"),
    reasons: jsonb("reasons").$type<string[]>().notNull().default([]),
    scoredBy: text("scored_by").$type<"model" | "rules">(),
    draftReply: text("draft_reply"),
    alertedAt: timestamp("alerted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("leads_created_idx").on(t.createdAt), index("leads_score_idx").on(t.score)],
);

// What happened to a lead and when, shown as a timeline on the lead page
export const leadEvents = pgTable(
  "lead_events",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lead_events_lead_idx").on(t.leadId)],
);

export type Lead = typeof leads.$inferSelect;
export type LeadEvent = typeof leadEvents.$inferSelect;
