import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "session";
export const SESSION_SECONDS = 7 * 24 * 60 * 60;

function secretKey() {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(secret);
}

export function createSessionToken(): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("dashboard")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secretKey());
}

export async function isValidSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const key = secretKey();
  try {
    await jwtVerify(token, key, { algorithms: ["HS256"], subject: "dashboard" });
    return true;
  } catch {
    return false; // expired, changed or signed with another secret
  }
}
