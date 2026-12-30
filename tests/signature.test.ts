import { describe, expect, it } from "vitest";
import { isValidSignature, signBody } from "@/lib/signature";

const secret = "secret";
const body = '{"name":"Asha"}';
const now = 1_800_000_000;
const time = String(now);
const signature = signBody(body, time, secret);

describe("isValidSignature", () => {
  it("accepts a correct signature", () => {
    expect(isValidSignature(body, time, signature, secret, now)).toBe(true);
  });

  it("rejects a changed body, a changed time and a wrong secret", () => {
    expect(isValidSignature(body + " ", time, signature, secret, now)).toBe(false);
    expect(isValidSignature(body, String(now + 1), signature, secret, now)).toBe(false);
    expect(isValidSignature(body, time, signature, "other", now)).toBe(false);
  });

  it("rejects old requests", () => {
    expect(isValidSignature(body, time, signature, secret, now + 299)).toBe(true);
    expect(isValidSignature(body, time, signature, secret, now + 301)).toBe(false);
  });

  it("rejects missing or badly formed headers", () => {
    expect(isValidSignature(body, null, signature, secret, now)).toBe(false);
    expect(isValidSignature(body, time, null, secret, now)).toBe(false);
    expect(isValidSignature(body, time, "short", secret, now)).toBe(false);
    expect(isValidSignature(body, "abc", signature, secret, now)).toBe(false);
  });
});
