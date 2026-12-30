"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";

export function ScoreAgainButton({ leadId, hasDraft }: { leadId: number; hasDraft: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    if (hasDraft && !window.confirm("This replaces the current draft reply. Continue?")) return;
    setBusy(true);
    const result = await sendJson(`/api/leads/${leadId}/process`, "POST");
    setBusy(false);
    setError(result.ok ? "" : result.error);
    router.refresh();
  }

  return (
    <div>
      <button className="btn-ghost" onClick={run} disabled={busy}>
        {busy ? "Scoring…" : hasDraft ? "Score again" : "Score now"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-hot">
          {error}
        </p>
      )}
    </div>
  );
}
