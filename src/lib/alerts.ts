import type { Lead } from "@/db/schema";

const TIMEOUT_MS = 10_000;

// Slack treats &, < and > as special, e.g. <!channel> would notify everyone
function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function buildAlert(lead: Lead, webhookUrl: string, appUrl: string) {
  const from = lead.company ? `${lead.name} (${lead.company})` : lead.name;
  const lines = [
    `Hot lead: ${from}, score ${lead.score}`,
    ...lead.reasons.map((reason) => `- ${reason}`),
    `${appUrl}/leads/${lead.id}`,
  ];

  if (new URL(webhookUrl).hostname.endsWith("discord.com")) {
    // allowed_mentions stops names like "@everyone" from notifying people
    return { content: lines.join("\n").slice(0, 2000), allowed_mentions: { parse: [] } };
  }
  return { text: escapeText(lines.join("\n")) };
}

export async function sendAlert(lead: Lead, webhookUrl: string, appUrl: string): Promise<void> {
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildAlert(lead, webhookUrl, appUrl)),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Alert failed with status ${res.status}`);
}
