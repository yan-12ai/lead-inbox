export type ApiResult = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

/** Sends JSON to our own API and turns every kind of failure into one message to show. */
export async function sendJson(url: string, method: "POST" | "PATCH", body?: unknown): Promise<ApiResult> {
  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, data } : { ok: false, error: data.error ?? "Something went wrong" };
  } catch {
    return { ok: false, error: "Could not reach the server" };
  }
}
