import { temperature } from "@/lib/scoring";

const STYLES = {
  hot: "bg-hot-soft text-hot",
  warm: "bg-warm-soft text-warm",
  cold: "bg-cold-soft text-cold",
};

export function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-sm text-ink-muted">Not scored</span>;
  const temp = temperature(score);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-sm font-medium ${STYLES[temp]}`}>
      <span className="tabular-nums">{score}</span>
      <span>{temp}</span>
    </span>
  );
}
