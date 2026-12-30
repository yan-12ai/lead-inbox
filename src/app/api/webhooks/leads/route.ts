import { after, NextResponse } from "next/server";
import { requireEnv } from "@/lib/config";
import { jsonError, parseJson, validationError } from "@/lib/http";
import { createLead, processLead } from "@/lib/leads";
import { isValidSignature } from "@/lib/signature";
import { leadSchema } from "@/lib/validation";

const MAX_BYTES = 20_000;

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length")) > MAX_BYTES) return jsonError(413, "Request is too large");

  // The signature covers the exact text that was sent, so read it before parsing
  const body = await req.text();
  if (Buffer.byteLength(body) > MAX_BYTES) return jsonError(413, "Request is too large");

  const valid = isValidSignature(
    body,
    req.headers.get("x-timestamp"),
    req.headers.get("x-signature"),
    requireEnv("WEBHOOK_SECRET"),
  );
  if (!valid) return jsonError(401, "Invalid signature");

  const parsed = leadSchema.safeParse(parseJson(body));
  if (!parsed.success) return validationError(parsed.error);

  const { id, duplicate } = await createLead(parsed.data);
  if (duplicate) return NextResponse.json({ id, duplicate });

  // Answer now and score afterwards, so the sender doesn't wait for the model
  after(() => processLead(id));
  return NextResponse.json({ id, duplicate }, { status: 202 });
}
