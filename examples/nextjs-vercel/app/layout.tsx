import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wisa · Server-side Workflow Runner (Vercel)",
  description:
    "Run Wisa workflows server-side in a Next.js route, deployable to Vercel."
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
