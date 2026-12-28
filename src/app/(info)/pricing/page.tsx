import type { Metadata } from "next";
import { config, payOptions } from "@/lib/server/config";

export const metadata: Metadata = { title: "Price · X Wrapped", description: "What X Wrapped costs and what you get." };

const UPDATED = "28 December 2026";

export default function Pricing() {
  const open = !!payOptions();
  const { own, mentions } = config.paidPosts;
  return (
    <>
      <h1>Price</h1>
      <div className="price">
        <p><b>₹{config.priceInr}</b> in India</p>
        <p><b>${config.priceUsd}</b> everywhere else</p>
      </div>
      <p>One payment for one X account. It is not a subscription and never renews. Any tax is shown at checkout before you pay.</p>
      {!open && <p className="note">Opening soon. You can&apos;t buy yet, but the demo is free to try.</p>}
      <h2>What you get</h2>
      <ul>
        <li>A personal 2026 recap made from your own X account: your best post, word of the year, the people you talk to most, your peak posting hour and more.</li>
        <li>A picture made for sharing, and your own link to the recap.</li>
        <li>It is made from your latest {own} posts and the latest {mentions} posts that mention you, not from your whole year. The pages say so too.</li>
      </ul>
      <h2>How it works</h2>
      <ol>
        <li>Pay on the Dodo Payments page.</li>
        <li>Sign in with X. We only ask to read, so we can&apos;t post, like or message for you.</li>
        <li>Your recap opens on this site, usually in under a minute.</li>
      </ol>
      <h2>Before you buy</h2>
      <p>Your X account must be public, and some pages are skipped if you have few posts. The free demo shows the design with made-up numbers.</p>
      <p className="when">Updated {UPDATED}</p>
    </>
  );
}
