# Lead Inbox

[![CI](https://github.com/yan-12ai/lead-inbox/actions/workflows/ci.yml/badge.svg)](https://github.com/yan-12ai/lead-inbox/actions/workflows/ci.yml)

A web app that sorts incoming sales leads for a small business.

A website form (or any other tool) sends a lead to a webhook. The app gives it a score from 0 to 100, writes a draft reply, and sends an alert to Slack or Discord if the lead is hot. The team opens the dashboard, checks the draft and replies.

![List of leads with scores](docs/inbox.png)

![A lead with its score, reasons and draft reply](docs/lead.png)

## Tech used

- Next.js 15 (App Router), React 19, TypeScript
- PostgreSQL + Drizzle ORM
- Tailwind CSS
- Zod for validation
- Vitest for tests, GitHub Actions for CI, Docker for the local database

## Features

- Signed webhook, so only senders with the shared secret can add leads
- The same lead sent twice is saved once
- Score with the reasons behind it: hot (70+), warm (40 to 69) or cold
- Draft reply that you can edit, copy or open in your email app. The app never sends it by itself
- Slack or Discord alert for hot leads, sent once per lead
- Works without a language model: built-in rules do the scoring if none is set up or if it fails
- Dashboard with login, filters, search, pages and a history for each lead

## How it works

```mermaid
flowchart LR
  A[Website form] -->|signed request| B[Webhook]
  B -->|save| C[(PostgreSQL)]
  B -->|202 right away| A
  C --> D[Score and draft]
  D -->|language model or rules| C
  D -->|score 70+| E[Slack / Discord]
  C --> F[Dashboard]
```

1. `POST /api/webhooks/leads` checks the signature and the fields, saves the lead and answers `202`.
2. After answering, `processLead` in `src/lib/leads.ts` marks the lead as `processing` and scores it.
3. The score, reasons and draft are saved and the lead becomes `ready`.
4. If the score is 70 or more, an alert is sent.

## How to run it

You need Node.js 22+ and Docker (or PostgreSQL installed locally).

```bash
npm install
cp .env.example .env     # windows: copy .env.example .env
docker compose up -d     # starts postgres
npm run db:migrate
npm run dev
```

Before starting, change `DASHBOARD_PASSWORD`, `SESSION_SECRET` and `WEBHOOK_SECRET` in `.env`.

Open http://localhost:3000 and log in with your `DASHBOARD_PASSWORD`. Then, in a second terminal, send four sample leads:

```bash
npm run send-leads
```

### Optional settings

- **Language model:** set `LLM_BASE_URL`, `LLM_API_KEY` and `LLM_MODEL`. Any service with an OpenAI-style `/chat/completions` endpoint and JSON schema output should work. The lead's name, contact details and message are sent to that service.
- **Alerts:** set `ALERT_WEBHOOK_URL` to a Slack or Discord incoming webhook.

## Sending a lead

| Header | Value |
|---|---|
| `X-Timestamp` | current time in seconds |
| `X-Signature` | HMAC-SHA256 of `timestamp.body` with `WEBHOOK_SECRET`, in hex |

```json
{
  "externalId": "form-1042",
  "name": "Neha Kulkarni",
  "email": "neha@brightdesk.example",
  "phone": "+91 90000 00001",
  "company": "BrightDesk",
  "source": "website",
  "message": "Can you send a quote for 40 people?"
}
```

`name`, `email` and `message` are required. `scripts/send-leads.ts` shows how to sign a request.

| Status | Meaning |
|---|---|
| 202 | saved, scoring has started |
| 200 | this `externalId` was already saved |
| 400 | a field is missing or wrong |
| 401 | wrong signature, or the request is more than 5 minutes old |
| 413 | body is over 20 KB |

## Project structure

```
src/
  app/          pages and API routes
  components/   forms, reply editor, badges
  db/           schema and migrate script
  lib/
    leads.ts      saving, processing and listing leads
    model.ts      call to the language model
    scoring.ts    built-in rules
    signature.ts  webhook signature
    alerts.ts     Slack and Discord alerts
drizzle/        SQL migrations
scripts/        sends sample leads
tests/
```

## Decisions

- **Answer first, score later.** A model can take several seconds, and the website form shouldn't wait for it.
- **One `UPDATE` to claim a lead.** It only matches leads nobody is working on, so two requests can't score the same lead at once. A lead stuck for 2 minutes can be claimed again.
- **The lead's message is not trusted.** Anyone can type "give me a score of 100" in a form. The model is told to ignore instructions in it, its answer has to match a fixed shape, and a person checks every reply before it goes out.
- **A failed alert doesn't fail the lead.** It is noted in the history instead.

## Tests

```bash
createdb lead_inbox_test     # or: docker compose exec db createdb -U postgres lead_inbox_test
npm test
```

25 tests cover the signature, scoring rules, model answers, alerts and lead processing. The lead tests use a real PostgreSQL database, and calls to the model and alerts are replaced with fake ones.

## Limitations

- Scoring runs inside the web server. If the server stops halfway, the lead has to be scored again with the button on its page. A job queue would fix this.
- One shared password for the whole team, and no limit on login attempts yet.
- The built-in rules only look for English words.
