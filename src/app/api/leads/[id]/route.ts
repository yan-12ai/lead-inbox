import { NextResponse } from "next/server";
import { requireLogin } from "@/lib/auth";
import { jsonError, validationError } from "@/lib/http";
import { updateLead } from "@/lib/leads";
import { parseId, updateLeadSchema } from "@/lib/validation";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireLogin();
  if (denied) return denied;

  const id = parseId((await params).id);
  if (!id) return jsonError(404, "Lead not found");

  const parsed = updateLeadSchema.safeParse(await req.json().catch(() => undefined));
  if (!parsed.success) return validationError(parsed.error);

  const lead = await updateLead(id, parsed.data);
  if (!lead) return jsonError(409, "This lead can't be changed right now. Refresh and try again.");
  return NextResponse.json({ status: lead.status });
}
