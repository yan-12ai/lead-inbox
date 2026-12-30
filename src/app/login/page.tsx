import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-sm px-4 py-24">
      <h1 className="text-2xl font-semibold text-brand">Lead Inbox</h1>
      <p className="mt-1 text-sm text-ink-muted">Log in to see and answer new leads.</p>
      <LoginForm />
    </main>
  );
}
