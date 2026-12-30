import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isValidSession } from "@/lib/session";

// Only redirects pages. API routes check the login themselves and answer 401.
export async function middleware(req: NextRequest) {
  const loggedIn = await isValidSession(req.cookies.get(SESSION_COOKIE)?.value);
  const isLogin = req.nextUrl.pathname === "/login";

  if (!loggedIn && !isLogin) return NextResponse.redirect(new URL("/login", req.url));
  if (loggedIn && isLogin) return NextResponse.redirect(new URL("/leads", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/", "/login", "/leads/:path*"] };
