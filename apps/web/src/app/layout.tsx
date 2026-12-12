// apps/web/src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import { Amiri } from "next/font/google";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "./providers";

/** মূল বাংলা ফন্ট: SolaimanLipi (shibir.org.bd-এর মতো) */
const bn = localFont({
  src: "./fonts/SolaimanLipi.ttf",
  variable: "--font-bn",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "থানা রিপোর্ট ব্যবস্থাপনা", template: "%s | থানা রিপোর্ট" },
  description: "শাখা ও থানার মাসিক রিপোর্ট ব্যবস্থাপনা সিস্টেম",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#114575",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn" className={`${bn.variable} ${amiri.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
