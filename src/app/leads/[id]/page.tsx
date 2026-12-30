import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ReplyEditor } from "@/components/ReplyEditor";
import { ScoreAgainButton } from "@/components/ScoreAgainButton";
import { ScoreBadge } from "@/components/ScoreBadge";
import { StatusLabel } from "@/components/StatusLabel";
import { formatDateTime } from "@/lib/format";
import { getLead } from "@/lib/leads";
import { parseId } from "@/lib/validation";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  const found = id ? await getLead(id) : null;
  if (!found) notFound();
  const { lead, events } = found;
  const working = lead.status === "new" || lead.status === "processing";

  return (
    <>
      {working && <AutoRefresh />}
      <Link href="/leads" className="text-sm text-brand underline">
        Back to leads
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{lead.name}</h1>
        <ScoreBadge score={lead.score} />
        <StatusLabel status={lead.status} />
      </div>

      <div className="mt-5 grid items-start gap-5 md:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-5">
          <section className="card">
            <h2 className="font-semibold">Message</h2>
            <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-wrap">{lead.message}</p>
          </section>
          {lead.draftReply && !working ? (
            // The key resets the text box when a new draft is written
            <ReplyEditor
              key={lead.draftReply}
              leadId={lead.id}
              email={lead.email}
              draft={lead.draftReply}
              replied={lead.status === "replied"}
            />
          ) : (
            <section className="card text-sm text-ink-muted">
              {lead.status === "failed" ? "Scoring failed. Try again with the button on this page." : "Writing a draft reply…"}
            </section>
          )}
        </div>

        <aside className="space-y-5">
          <section className="card">
            <h2 className="font-semibold">Why this score</h2>
            {lead.reasons.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {lead.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">Not scored yet</p>
            )}
            {lead.scoredBy && (
              <p className="mt-3 text-sm text-ink-muted">
                Scored by {lead.scoredBy === "model" ? "the language model" : "the built-in rules"}
              </p>
            )}
            {lead.status !== "replied" && (
              <div className="mt-3">
                <ScoreAgainButton leadId={lead.id} hasDraft={Boolean(lead.draftReply)} />
              </div>
            )}
          </section>

          <section className="card text-sm">
            <h2 className="text-base font-semibold">Contact</h2>
            <dl className="mt-2 space-y-2">
              {[
                ["Email", lead.email],
                ["Phone", lead.phone],
                ["Company", lead.company],
                ["Source", lead.source],
              ].map(
                ([label, value]) =>
                  value && (
                    <div key={label}>
                      <dt className="text-ink-muted">{label}</dt>
                      <dd className="break-words">{value}</dd>
                    </div>
                  ),
              )}
            </dl>
          </section>

          <section className="card text-sm">
            <h2 className="text-base font-semibold">History</h2>
            <ol className="mt-2 space-y-2">
              {events.map((event) => (
                <li key={event.id}>
                  {event.message}
                  <span className="block text-ink-muted">{formatDateTime(event.createdAt)}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}
