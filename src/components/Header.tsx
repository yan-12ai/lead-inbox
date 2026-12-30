"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";

export function Header() {
  const router = useRouter();

  async function logout() {
    await sendJson("/api/auth/logout", "POST");
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        <Link href="/leads" className="mr-auto font-semibold text-brand">
          Lead Inbox
        </Link>
        <Link href="/leads/new" className="btn-ghost">
          Add lead
        </Link>
        <button onClick={logout} className="btn-ghost">
          Log out
        </button>
      </div>
    </header>
  );
}
