import type { Metadata } from "next";
import Support from "@/components/Support";

export const metadata: Metadata = { title: "Refunds · X Wrapped", description: "When you get your money back from X Wrapped." };

const UPDATED = "28 December 2026";

export default function Refunds() {
  return (
    <>
      <h1>Refunds</h1>
      <h2>You get a full refund if</h2>
      <ul>
        <li>you paid and we couldn&apos;t make your recap,</li>
        <li>you were charged twice, or</li>
        <li>your recap is broken and we can&apos;t fix it.</li>
      </ul>
      <p>You can also change your mind and get a full refund any time before you sign in with X.</p>
      <h2>When we don&apos;t refund</h2>
      <p>Once your recap has been made and works, we can&apos;t refund it just because you changed your mind. It is made for you straight away, and we pay X for the data. This doesn&apos;t take away any refund rights the law gives you.</p>
      <h2>How to ask</h2>
      <p>Contact <Support /> within 14 days of paying. Send your X username and the payment ID from your receipt. Never send card or UPI details.</p>
      <p>Refunds go back to the way you paid. How long that takes depends on your bank.</p>
      <h2>Cancelling</h2>
      <p>There is nothing to cancel. You pay once and it never renews.</p>
      <p className="when">Updated {UPDATED}</p>
    </>
  );
}
