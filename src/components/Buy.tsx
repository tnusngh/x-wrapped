"use client";

import Link from "next/link";
import { useState } from "react";
import type { PayOptions } from "@/lib/server/config";
import { Disc, Stage, XStar } from "./kit";
import { useCurrency } from "./useCurrency";

const small = { textDecoration: "underline", color: "inherit" } as const;

/** Our checkout page: what you get and what it costs. The money part happens on Dodo's own page after "pay". */
export default function Buy({ prices, open, posts }: { prices: PayOptions; open: boolean; posts: number }) {
  const guess = useCurrency();
  const [picked, setPicked] = useState<"INR" | "USD" | null>(null);
  const [leaving, setLeaving] = useState(false);
  const want = picked ?? guess;
  const cur = prices[want] ? want : prices.INR ? "INR" : "USD";
  const price = prices[cur];
  return (
    <main className="h-svh w-full">
      <Stage bg={{ tex: "purple" }}>
        <Link href="/" className="xbtn" aria-label="Back to the home page" style={{ position: "absolute", top: 12, left: 12, zIndex: 5, textDecoration: "none" }}>←</Link>
        <form className="page enter" action="/api/pay/start" method="post" onSubmit={() => setLeaving(true)} style={{ paddingTop: 30, gap: 10 }}>
          <input type="hidden" name="currency" value={cur} />
          <div style={{ position: "relative", height: 74 }}>
            <Disc size={74} />
            <XStar size={40} style={{ position: "absolute", right: -26, top: -8 }} />
          </div>
          <h1 className="display lift" style={{ fontSize: 23 }}>ur real 2026<br />on a CD</h1>

          <div className="spec" style={{ transform: "rotate(-1.2deg)", boxShadow: "4px 4px 0 var(--ink)", border: "2.5px solid var(--ink)", padding: "11px 13px" }}>
            <div className="r" style={{ fontWeight: 700 }}><span>X WRAPPED 2026</span><span>x1</span></div>
            <hr />
            {["the post that ATE", "word of ur year", "ur ride or dies", "ur peak yapping hour", "pic + link to share"].map((t) => (
              <div key={t} className="r"><span>{t}</span><span>✓</span></div>
            ))}
            <hr />
            <div className="r" style={{ alignItems: "center" }}>
              <span style={{ fontWeight: 700 }}>ONE TIME</span>
              <span className="display" style={{ fontSize: 26, background: "var(--ink)", color: "var(--acid)", padding: "5px 8px" }}>{price}</span>
            </div>
            <div style={{ fontSize: 8, marginTop: 6 }}>from ur latest {posts} posts + mentions.<br />any tax shows before u pay.</div>
          </div>

          {prices.INR && prices.USD && (
            <div role="group" aria-label="Currency" style={{ display: "flex", border: "1.5px solid var(--chrome)", background: "var(--ink)" }}>
              {(["INR", "USD"] as const).map((c) => (
                <button key={c} type="button" aria-pressed={c === cur} onClick={() => setPicked(c)} className="mono" style={{ border: 0, cursor: "pointer", padding: "7px 13px", fontSize: 8.5, fontWeight: 700, background: c === cur ? "var(--acid)" : "transparent", color: c === cur ? "var(--ink)" : "var(--bone)" }}>
                  {c === "INR" ? "₹ India" : "$ elsewhere"}
                </button>
              ))}
            </div>
          )}

          <button className="btn fat" type="submit" disabled={!open || leaving} style={{ width: "100%", background: "#fff", fontSize: 12, padding: "13px 8px", opacity: 1 }}>
            {!open ? "opening soon 👀" : leaving ? "opening checkout…" : `pay ${price} ▶`}
          </button>

          <div className="glass mono" style={{ fontSize: 8, lineHeight: 1.7, color: "#fff", padding: "7px 8px" }}>
            {cur === "INR" ? "🔒 UPI or card" : "🔒 card"}, safely on Dodo Payments<br />
            {open ? <a href="/api/pay/return" style={small}>already paid?</a> : <Link href="/" style={small}>try the free demo</Link>} · <Link href="/refunds" style={small}>refunds</Link> · <Link href="/terms" style={small}>terms</Link>
          </div>
        </form>
      </Stage>
    </main>
  );
}
