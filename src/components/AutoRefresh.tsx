"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Reloads the page data every 2 seconds. Only rendered while a lead is being scored. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 2000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
