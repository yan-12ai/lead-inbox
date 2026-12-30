"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";

type Props = { leadId: number; email: string; draft: string; replied: boolean };

export function ReplyEditor({ leadId, email, draft, replied }: Props) {
  const router = useRouter();
  const [text, setText] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ error: boolean; text: string } | null>(null);
  const changed = text !== draft;

  async function save(changes: { draftReply?: string; status?: "ready" | "replied" }, message: string) {
    setBusy(true);
    const result = await sendJson(`/api/leads/${leadId}`, "PATCH", changes);
    setBusy(false);
    setNote(result.ok ? { error: false, text: message } : { error: true, text: result.error });
    if (result.ok) router.refresh();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote({ error: false, text: "Copied" });
    } catch {
      setNote({ error: true, text: "Copy was blocked. Select the text and copy it instead." });
    }
  }

  const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Re: your enquiry")}&body=${encodeURIComponent(text)}`;

  return (
    <section className="card">
      <label htmlFor="reply" className="font-semibold">
        Draft reply
      </label>
      <p className="mt-1 text-sm text-ink-muted">Check it before you send. Nothing is sent from here on its own.</p>
      <textarea
        id="reply"
        className="input mt-3 min-h-60 leading-relaxed"
        value={text}
        maxLength={5000}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a href={mailto} className="btn">
          Open in email
        </a>
        <button className="btn-ghost" onClick={copy}>
          Copy
        </button>
        <button
          className="btn-ghost"
          disabled={busy || !changed || !text.trim()}
          onClick={() => save({ draftReply: text }, "Saved")}
        >
          Save changes
        </button>
        <button
          className="btn-ghost sm:ml-auto"
          disabled={busy}
          onClick={() =>
            replied
              ? save({ status: "ready" }, "Reopened")
              : save({ status: "replied", ...(changed && text.trim() ? { draftReply: text } : {}) }, "Marked as replied")
          }
        >
          {replied ? "Reopen" : "Mark as replied"}
        </button>
      </div>
      <p role="status" className={`mt-2 min-h-5 text-sm ${note?.error ? "text-hot" : "text-ink-muted"}`}>
        {note?.text}
      </p>
    </section>
  );
}
