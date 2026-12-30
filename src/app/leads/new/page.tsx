import { NewLeadForm } from "@/components/NewLeadForm";

export default function NewLeadPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold">Add a lead</h1>
      <p className="mt-1 text-sm text-ink-muted">For leads that came by phone or in person. It is scored like any other.</p>
      <NewLeadForm />
    </div>
  );
}
