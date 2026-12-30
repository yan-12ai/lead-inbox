import { after, NextResponse } from "next/server";
import { requireLogin } from "@/lib/auth";
import { validationError } from "@/lib/http";
import { createLead, processLead } from "@/lib/leads";
import { leadSchema } from "@/lib/validation";

// Adds a lead by hand from the dashboard
export async function POST(req: Request) {
  const denied = await requireLogin();
  if (denied) return denied;

  const parsed = leadSchema.omit({ externalId: true }).safeParse(await req.json().catch(() => undefined));
  if (!parsed.success) return validationError(parsed.error);

  const { id } = await createLead({ ...parsed.data, externalId: undefined, source: parsed.data.source ?? "manual" });
  after(() => processLead(id));
  return NextResponse.json({ id }, { status: 201 });
}
