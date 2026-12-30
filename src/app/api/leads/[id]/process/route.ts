import { NextResponse } from "next/server";
import { requireLogin } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { processLead } from "@/lib/leads";
import { parseId } from "@/lib/validation";

// Scores the lead again, for example after a failure
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireLogin();
  if (denied) return denied;

  const id = parseId((await params).id);
  if (!id) return jsonError(404, "Lead not found");

  if (!(await processLead(id))) return jsonError(409, "This lead can't be scored right now");
  return NextResponse.json({ ok: true });
}
