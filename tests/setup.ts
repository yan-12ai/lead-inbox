// Tests use their own database, so they never touch development data
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/lead_inbox_test";
process.env.SESSION_SECRET = "test-secret-that-is-at-least-32-characters";
