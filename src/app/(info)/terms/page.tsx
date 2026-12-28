import type { Metadata } from "next";
import Link from "next/link";
import Support from "@/components/Support";
import { config } from "@/lib/server/config";

export const metadata: Metadata = { title: "Terms · X Wrapped", description: "The rules for using X Wrapped." };

const UPDATED = "28 December 2026";

export default function Terms() {
  return (
    <>
      <h1>Terms</h1>
      <p>These are the rules for using X Wrapped, a website run by <a href={`https://x.com/${config.supportX}`}>@{config.supportX}</a>. By using it or buying from it, you agree to them.</p>
      <h2>What this is</h2>
      <p>X Wrapped makes a fun recap of an X account for 2026. The free demo uses made-up numbers. The paid recap uses real posts from the account you sign in with.</p>
      <h2>It is for fun</h2>
      <p>Some numbers are estimates, such as hours on X, and the paid recap reads only your latest posts. The jokes are picked by a computer and can miss. Please don&apos;t rely on any of it for something serious.</p>
      <h2>Your account</h2>
      <ul>
        <li>Sign in only with an X account that is yours or that you are allowed to use.</li>
        <li>You must be old enough to use X. If you are under 18, ask a parent or guardian before you pay.</li>
        <li>Your posts stay yours. You allow us to read them and show them in your recap.</li>
      </ul>
      <h2>Your recap page is public</h2>
      <p>Anyone who has your link or types your username can see it. You can ask us to delete it at any time.</p>
      <h2>Paying</h2>
      <p>Payments are handled by Dodo Payments, the reseller and merchant of record for your order, and their terms apply to the payment too. See <Link href="/pricing">price</Link> and <Link href="/refunds">refunds</Link>.</p>
      <h2>Please don&apos;t</h2>
      <p>Don&apos;t attack or overload the site, get around its limits, or use a recap to harass anyone. We may block people who do.</p>
      <h2>If something goes wrong</h2>
      <p>The site depends on X and other services, so it can be slow or unavailable. If you paid and we can&apos;t make your recap, you get your money back. As far as the law allows, the most we owe you is what you paid. Nothing here takes away rights the law gives you.</p>
      <h2>Changes and questions</h2>
      <p>If these terms change, the new version appears on this page with a new date. Questions: <Support />.</p>
      <p className="when">Updated {UPDATED}</p>
    </>
  );
}
