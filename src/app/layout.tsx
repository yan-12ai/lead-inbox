import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead Inbox",
  description: "Scores incoming sales leads and drafts replies",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
