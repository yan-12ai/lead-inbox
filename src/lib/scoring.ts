import type { Lead } from "@/db/schema";

export type LeadDetails = Pick<Lead, "name" | "email" | "phone" | "company" | "source" | "message">;

export type LeadResult = {
  score: number; // 0 to 100
  reasons: string[];
  reply: string;
};

export const HOT_SCORE = 70;
export const WARM_SCORE = 40;

export type Temperature = "hot" | "warm" | "cold";

export function temperature(score: number): Temperature {
  if (score >= HOT_SCORE) return "hot";
  if (score >= WARM_SCORE) return "warm";
  return "cold";
}

const FREE_EMAIL = /@(gmail|yahoo|hotmail|outlook|rediffmail|icloud)\./i;

// Each rule adds (or removes) points. Order here is the order the reasons are shown in.
const RULES: { points: number; reason: string; test: (lead: LeadDetails) => boolean }[] = [
  {
    points: 25,
    reason: "Asks about price or a quote",
    test: (l) => /\b(price|pricing|cost|quote|quotation|budget|rates?|charges|fees?)\b/i.test(l.message),
  },
  {
    points: 25,
    reason: "Wants to start soon",
    test: (l) => /\b(urgent|asap|today|tomorrow|immediately|this week|next week|this month)\b/i.test(l.message),
  },
  {
    points: 15,
    reason: "Asks for a call, demo or visit",
    test: (l) => /\b(call|demo|meeting|visit|trial|appointment)\b/i.test(l.message),
  },
  { points: 10, reason: "Gave a company name", test: (l) => Boolean(l.company) },
  { points: 10, reason: "Gave a phone number", test: (l) => Boolean(l.phone) },
  { points: 5, reason: "Uses a work email", test: (l) => !FREE_EMAIL.test(l.email) },
  {
    points: -40,
    reason: "Looks like someone selling to us",
    test: (l) => /\b(seo|backlinks?|guest post|we offer|our services|rank(ing)? on google)\b/i.test(l.message),
  },
];

/** Simple scoring that works without any outside service. Also the fallback when the model fails. */
export function scoreWithRules(lead: LeadDetails, businessName: string): LeadResult {
  const matched = RULES.filter((rule) => rule.test(lead));
  const total = matched.reduce((sum, rule) => sum + rule.points, 10);
  const firstName = lead.name.split(/\s+/)[0];

  return {
    score: Math.max(0, Math.min(100, total)),
    reasons: matched.length ? matched.map((rule) => rule.reason) : ["No strong buying signals"],
    reply:
      `Hi ${firstName},\n\n` +
      `Thank you for contacting ${businessName}. We have received your message and would be happy to help.\n\n` +
      `${lead.phone ? "Is there a good time for us to call you?" : "Could you share a phone number and a good time to call?"}\n\n` +
      `Regards,\n${businessName}`,
  };
}
