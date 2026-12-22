import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import KeyboardFocus from "@/components/KeyboardFocus";
import "./globals.css";

const text = Sofia_Sans({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const display = Sofia_Sans_Extra_Condensed({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "SHOWUP — Workout planner",
  description: "Show up. Pick focus, time, level. Get a workout. Log it. Done.",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg", apple: "/icon-180.png" },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "SHOWUP" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${display.variable}`}>
      <body><KeyboardFocus />{children}</body>
    </html>
  );
}
