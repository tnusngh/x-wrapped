import Link from "next/link";
import InfoLinks from "@/components/InfoLinks";

// Shared look for the price / terms / privacy / refunds / contact pages: plain, readable, scrolls normally.
export default function InfoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="info">
      <header><Link href="/" className="display">X Wrapped</Link></header>
      <main>{children}</main>
      <footer>
        <InfoLinks style={{ gap: "4px 18px", justifyContent: "flex-start" }} />
        <p>X Wrapped is an independent project. It is not made, sponsored or approved by X Corp.</p>
      </footer>
    </div>
  );
}
