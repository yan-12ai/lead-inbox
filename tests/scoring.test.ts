import { describe, expect, it } from "vitest";
import { scoreWithRules, temperature, type LeadDetails } from "@/lib/scoring";

const lead = (changes: Partial<LeadDetails>): LeadDetails => ({
  name: "Asha Rao",
  email: "asha@gmail.com",
  phone: null,
  company: null,
  source: "website",
  message: "Hello",
  ...changes,
});

describe("scoreWithRules", () => {
  it("gives a hot score to an urgent buyer", () => {
    const result = scoreWithRules(
      lead({ email: "asha@office.example", company: "Office", phone: "1", message: "Need a quote this week, please call" }),
      "Gym",
    );
    expect(result.score).toBe(100);
    expect(temperature(result.score)).toBe("hot");
    expect(result.reasons).toContain("Asks about price or a quote");
  });

  it("gives a low score to a plain message", () => {
    const result = scoreWithRules(lead({}), "Gym");
    expect(result.score).toBe(10);
    expect(result.reasons).toEqual(["No strong buying signals"]);
  });

  it("never goes below 0 for sales pitches", () => {
    expect(scoreWithRules(lead({ message: "We offer SEO and backlinks" }), "Gym").score).toBe(0);
  });

  it("matches whole words only", () => {
    // "recall" contains "call", "operate" contains "rate"
    expect(scoreWithRules(lead({ message: "I recall how you operate" }), "Gym").score).toBe(10);
  });

  it("asks for a phone number only when there isn't one", () => {
    expect(scoreWithRules(lead({}), "Gym").reply).toContain("share a phone number");
    expect(scoreWithRules(lead({ phone: "1" }), "Gym").reply).not.toContain("share a phone number");
  });
});

describe("temperature", () => {
  it("uses 70 and 40 as the limits", () => {
    expect([70, 69, 40, 39].map(temperature)).toEqual(["hot", "warm", "warm", "cold"]);
  });
});
