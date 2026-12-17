import type { Metadata, Viewport } from "next";
import { Geist, Space_Mono, Unbounded, UnifrakturMaguntia } from "next/font/google";
import "./globals.css";

const body = Geist({ variable: "--f-body", subsets: ["latin"] });
const display = Unbounded({ variable: "--f-display", subsets: ["latin"], weight: ["600", "800", "900"] });
const gothic = UnifrakturMaguntia({ variable: "--f-gothic", subsets: ["latin"], weight: "400" });
const mono = Space_Mono({ variable: "--f-mono", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "X Wrapped — ur 2026 on X, remastered",
  description: "Drop ur X username and get ur year on X pressed onto a CD: hours on the timeline, word of the year, the post that ATE, the one that flopped, ur ride or dies, and who's lowkey obsessed w/ u.",
  openGraph: { title: "X Wrapped — ur 2026 on X, remastered", description: "ur year on X, xposed 💀 get urs." },
  twitter: { card: "summary_large_image", title: "X Wrapped — ur 2026 on X, remastered" },
};

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} ${gothic.variable} ${mono.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
