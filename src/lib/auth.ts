import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireEnv } from "./config";
import { SESSION_COOKIE, isValidSession } from "./session";

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Hashing first gives both sides the same length, which timingSafeEqual needs. */
export function isDashboardPassword(given: string): boolean {
  return timingSafeEqual(hash(given), hash(requireEnv("DASHBOARD_PASSWORD")));
}

/** For API routes: returns a 401 response if logged out, or null if everything is fine. */
export async function requireLogin(): Promise<NextResponse | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (await isValidSession(token)) return null;
  return NextResponse.json({ error: "Please log in" }, { status: 401 });
}
