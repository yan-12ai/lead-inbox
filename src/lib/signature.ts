import { createHmac, timingSafeEqual } from "node:crypto";

// Requests older than this are rejected, so a captured request can't be sent again later
const MAX_AGE_SECONDS = 5 * 60;

/** Signature = HMAC-SHA256 of "timestamp.body" using the shared secret. */
export function signBody(body: string, timestamp: string, secret: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function isValidSignature(
  body: string,
  timestamp: string | null,
  signature: string | null,
  secret: string,
  nowSeconds = Date.now() / 1000,
): boolean {
  if (!timestamp || !signature || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > MAX_AGE_SECONDS) return false;

  const expected = Buffer.from(signBody(body, timestamp, secret));
  const given = Buffer.from(signature);
  // timingSafeEqual takes the same time wherever the difference is, but needs equal lengths
  return expected.length === given.length && timingSafeEqual(expected, given);
}
