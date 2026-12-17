import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-sans-x", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif-x", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "X Wrapped — your 2026 on X",
  description: "Type your X username and get your year on X, wrapped: top post, funniest reply, your favorite humans, and more.",
  openGraph: {
    title: "X Wrapped — your 2026 on X",
    description: "Your top post, funniest reply, favorite humans and your X persona. Get yours.",
  },
  twitter: { card: "summary_large_image", title: "X Wrapped — your 2026 on X" },
};

export const viewport: Viewport = { themeColor: "#0b0b10" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
