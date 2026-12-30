import { NextResponse } from "next/server";
import { z } from "zod";
import { isDashboardPassword } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { SESSION_COOKIE, SESSION_SECONDS, createSessionToken } from "@/lib/session";

const loginSchema = z.object({ password: z.string().min(1).max(200) });

export async function POST(req: Request) {
  const parsed = loginSchema.safeParse(await req.json().catch(() => undefined));
  if (!parsed.success || !isDashboardPassword(parsed.data.password)) return jsonError(401, "Wrong password");

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return res;
}
