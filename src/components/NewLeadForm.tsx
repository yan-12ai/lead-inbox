"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";

const FIELDS = [
  { name: "name", label: "Name", type: "text", required: true, max: 100 },
  { name: "email", label: "Email", type: "email", required: true, max: 200 },
  { name: "phone", label: "Phone", type: "tel", required: false, max: 30 },
  { name: "company", label: "Company", type: "text", required: false, max: 100 },
];

export function NewLeadForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const result = await sendJson("/api/leads", "POST", values);
    if (result.ok) {
      router.push(`/leads/${result.data.id}`);
      return;
    }
    setError(result.error);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card mt-5 grid gap-4 sm:grid-cols-2">
      {FIELDS.map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="mb-1 block text-sm font-medium">
            {f.label} {!f.required && <span className="font-normal text-ink-muted">(optional)</span>}
          </label>
          <input id={f.name} name={f.name} type={f.type} required={f.required} maxLength={f.max} className="input" />
        </div>
      ))}
      <div className="sm:col-span-2">
        <label htmlFor="message" className="mb-1 block text-sm font-medium">
          Message
        </label>
        <textarea id="message" name="message" required maxLength={4000} className="input min-h-32" />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn" disabled={busy}>
          {busy ? "Adding…" : "Add lead"}
        </button>
        {error && (
          <p role="alert" className="text-sm text-hot">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
