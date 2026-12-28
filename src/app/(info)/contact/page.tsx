import type { Metadata } from "next";
import Support from "@/components/Support";

export const metadata: Metadata = { title: "Contact · X Wrapped", description: "How to reach X Wrapped." };

export default function Contact() {
  return (
    <>
      <h1>Contact</h1>
      <p>Questions, refunds or something broken? Reach us at:</p>
      <p className="big"><Support /></p>
      <h2>To help us help you</h2>
      <ul>
        <li>Tell us your X username.</li>
        <li>If it&apos;s about a payment, add the payment ID from your receipt.</li>
        <li>Never send passwords, card details or UPI PINs. We will never ask for them.</li>
      </ul>
      <h2>Delete your recap</h2>
      <p>Send us your X username and say you want it deleted.</p>
    </>
  );
}
