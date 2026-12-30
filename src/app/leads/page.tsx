import Link from "next/link";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ScoreBadge } from "@/components/ScoreBadge";
import { StatusLabel } from "@/components/StatusLabel";
import { formatDateTime } from "@/lib/format";
import { PAGE_SIZE, countLeads, listLeads } from "@/lib/leads";
import type { Temperature } from "@/lib/scoring";

type Search = Record<string, string | string[] | undefined>;

const TABS = [
  { key: "all", label: "All" },
  { key: "hot", label: "Hot" },
  { key: "warm", label: "Warm" },
  { key: "cold", label: "Cold" },
] as const;

function buildUrl(params: { temp?: string; q?: string; page?: number }) {
  const query = new URLSearchParams();
  if (params.temp && params.temp !== "all") query.set("temp", params.temp);
  if (params.q) query.set("q", params.q);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const text = query.toString();
  return text ? `/leads?${text}` : "/leads";
}

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Search> }) {
  // Filters live in the URL, so a refresh or a shared link shows the same list
  const params = await searchParams;
  const tab = TABS.find((t) => t.key === params.temp)?.key ?? "all";
  const temp: Temperature | undefined = tab === "all" ? undefined : tab;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const page = Math.min(10_000, Math.max(1, Math.floor(Number(params.page)) || 1));

  const [{ items, total }, counts] = await Promise.all([listLeads({ temp, q, page }), countLeads()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const working = items.some((lead) => lead.status === "new" || lead.status === "processing");

  return (
    <>
      {working && <AutoRefresh />}
      <h1 className="text-xl font-semibold">Leads</h1>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <nav aria-label="Filter by score" className="flex gap-1">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={buildUrl({ temp: t.key, q })}
              aria-current={tab === t.key ? "page" : undefined}
              className={`rounded-md px-3 py-2 text-sm ${tab === t.key ? "bg-brand text-white" : "hover:bg-line/60"}`}
            >
              {t.label} <span className="tabular-nums opacity-75">{counts[t.key]}</span>
            </Link>
          ))}
        </nav>
        <form action="/leads" className="flex w-full gap-2 sm:ml-auto sm:w-auto">
          {tab !== "all" && <input type="hidden" name="temp" value={tab} />}
          <input key={q} name="q" defaultValue={q} aria-label="Search leads" placeholder="Search leads" className="input" />
          <button className="btn-ghost">Search</button>
        </form>
      </div>

      {items.length === 0 ? (
        <div className="card mt-5 py-12 text-center">
          <p className="font-medium">{counts.all === 0 ? "No leads yet" : "No leads match"}</p>
          <p className="mt-1 text-sm text-ink-muted">
            {counts.all === 0 ? "Leads sent to the webhook show up here." : "Try another filter or search."}
          </p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {items.map((lead) => (
            <li key={lead.id}>
              <Link
                href={`/leads/${lead.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface sm:grid-cols-[6.5rem_1fr_auto]"
              >
                <div className="col-start-2 row-start-1 sm:col-start-1">
                  <ScoreBadge score={lead.score} />
                </div>
                <div className="col-start-1 row-start-1 min-w-0 sm:col-start-2">
                  <p className="truncate font-medium">
                    {lead.name}
                    {lead.company && <span className="font-normal text-ink-muted">, {lead.company}</span>}
                  </p>
                  <p className="truncate text-sm text-ink-muted">{lead.message}</p>
                </div>
                <div className="col-span-2 flex gap-3 sm:col-span-1 sm:block sm:text-right">
                  <StatusLabel status={lead.status} />
                  <p className="text-sm text-ink-muted">{formatDateTime(lead.createdAt)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link className="btn-ghost" href={buildUrl({ temp: tab, q, page: page - 1 })}>Newer</Link> : <span />}
          <span className="text-ink-muted">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link className="btn-ghost" href={buildUrl({ temp: tab, q, page: page + 1 })}>Older</Link> : <span />}
        </nav>
      )}
    </>
  );
}
