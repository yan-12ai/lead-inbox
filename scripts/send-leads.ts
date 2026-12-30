import "dotenv/config";
import { signBody } from "../src/lib/signature";

// Sends a few sample leads to the webhook, signed the way a real sender would.
const url = `${process.env.APP_URL ?? "http://localhost:3000"}/api/webhooks/leads`;

const samples = [
  {
    externalId: "sample-1",
    name: "Neha Kulkarni",
    email: "neha@brightdesk.example",
    phone: "+91 90000 00001",
    company: "BrightDesk",
    source: "website",
    message: "We need a corporate wellness plan for 40 people starting next week. Can you send a quote and set up a call tomorrow?",
  },
  {
    externalId: "sample-2",
    name: "Rohan Mehta",
    email: "rohan.mehta@gmail.com",
    phone: "+91 90000 00002",
    source: "instagram",
    message: "Hi, what is the price for a 3 month membership?",
  },
  {
    externalId: "sample-3",
    name: "Sam Carter",
    email: "sam@rankfast.example",
    company: "RankFast",
    source: "website",
    message: "We offer SEO and backlinks to get your gym ranking on Google. Reply for our packages.",
  },
  {
    externalId: "sample-4",
    name: "Isha Patil",
    email: "isha.patil@gmail.com",
    source: "website",
    message: "Do you have a women's batch in the morning?",
  },
];

async function main() {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) throw new Error("WEBHOOK_SECRET is not set");

  for (const lead of samples) {
    const body = JSON.stringify(lead);
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Timestamp": timestamp,
        "X-Signature": signBody(body, timestamp, secret),
      },
      body,
    });
    console.log(lead.name, res.status, await res.text());
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
