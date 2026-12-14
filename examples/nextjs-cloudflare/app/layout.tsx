import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wisa · Server-side Workflow Runner (Cloudflare)",
  description:
    "Run Wisa workflows server-side in a Next.js route on Cloudflare Workers."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
