import type { Metadata, Viewport } from "next";
import { Caveat, Geist, Shrikhand, Space_Mono } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-sans-x", subsets: ["latin"] });
const display = Shrikhand({ variable: "--font-display-x", subsets: ["latin"], weight: "400" });
const hand = Caveat({ variable: "--font-hand-x", subsets: ["latin"], weight: ["500", "700"] });
const mono = Space_Mono({ variable: "--font-mono-x", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "X Wrapped — your 2026 on X",
  description: "Paste your X profile and get your year on X as a scrapbook: top post, word of the year, your camera roll era, your ride or dies, and your X persona.",
  openGraph: {
    title: "X Wrapped — your 2026 on X",
    description: "Your year on X, scrapbooked. Get yours.",
  },
  twitter: { card: "summary_large_image", title: "X Wrapped — your 2026 on X" },
};

export const viewport: Viewport = { themeColor: "#ff5a1f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${hand.variable} ${mono.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
