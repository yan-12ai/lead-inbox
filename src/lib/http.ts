import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export function validationError(err: ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) fields[issue.path.join(".") || "form"] ??= issue.message;
  return NextResponse.json({ error: Object.values(fields)[0], fields }, { status: 400 });
}

/** Returns undefined instead of throwing when the text isn't valid JSON. */
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
