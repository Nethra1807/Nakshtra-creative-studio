import type { Metadata } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600"],
});

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Nakshatra Creative Studio",
  // Was "Curated design matching for clients and creators" — a leftover
  // from the original marketplace-model architecture, pivoted away from
  // very early in this project. Corrected to match the actual current
  // business, using language already established in Hero rather than
  // inventing new marketing copy.
  description:
    "Independent design studio for brand identity, UI/UX, and digital design — shaped personally, from the first sketch to the final file.",
  openGraph: {
    title: "Nakshatra Creative Studio",
    description:
      "Independent design studio for brand identity, UI/UX, and digital design — shaped personally, from the first sketch to the final file.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
