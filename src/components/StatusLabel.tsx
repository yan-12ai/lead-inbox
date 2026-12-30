import type { Lead } from "@/db/schema";

const LABELS: Record<Lead["status"], string> = {
  new: "Waiting",
  processing: "Scoring…",
  ready: "Needs reply",
  replied: "Replied",
  failed: "Failed",
};

export function StatusLabel({ status }: { status: Lead["status"] }) {
  const color = status === "failed" ? "text-hot" : status === "ready" ? "text-ink" : "text-ink-muted";
  return <span className={`text-sm ${color}`}>{LABELS[status]}</span>;
}
