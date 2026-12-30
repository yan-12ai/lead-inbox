import type { ModelConfig } from "./model";

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See .env.example`);
  return value;
}

export function getSettings() {
  const env = process.env;
  const businessName = env.BUSINESS_NAME || "our team";

  const model: ModelConfig | null =
    env.LLM_API_KEY && env.LLM_BASE_URL && env.LLM_MODEL
      ? {
          baseUrl: env.LLM_BASE_URL,
          apiKey: env.LLM_API_KEY,
          model: env.LLM_MODEL,
          businessName,
          businessDescription: env.BUSINESS_DESCRIPTION || "",
        }
      : null;

  return {
    businessName,
    model,
    alertUrl: env.ALERT_WEBHOOK_URL || null,
    appUrl: (env.APP_URL || "http://localhost:3000").replace(/\/+$/, ""),
  };
}

export type Settings = ReturnType<typeof getSettings>;
