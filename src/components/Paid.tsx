"use client";

import { Disc, Stage } from "./kit";

/** Shown after Dodo confirms the money arrived (/api/pay/return checks that first). Next step: the X login. */
export default function Paid() {
  return (
    <main className="h-svh w-full">
      <Stage bg={{ tex: "neon1" }}>
        <div className="page enter" style={{ paddingTop: 24, gap: 14 }}>
          <div style={{ position: "relative" }}>
            <Disc size={128} spin="spin-fast" />
            <div className="burst k" style={{ position: "absolute", width: 70, right: -34, bottom: -14, transform: "rotate(10deg)", fontSize: 13 }}>paid<br />✓</div>
          </div>
          <h1 className="chunk display" style={{ fontSize: 25, padding: "9px 12px", transform: "rotate(-2.5deg)" }}>ur in, bestie</h1>
          <div className="spec" style={{ border: "2.5px solid var(--ink)", boxShadow: "4px 4px 0 var(--ink)", fontSize: 9.5, lineHeight: 1.7, padding: "11px 13px" }}>
            <div className="r"><span>1. pay</span><b>DONE ✓</b></div>
            <div className="r"><span>2. sign in with 𝕏</span><b>← u r here</b></div>
            <div className="r"><span>3. watch ur year</span><b>💿</b></div>
          </div>
          <a className="btn fat" href="/api/auth/x/login" style={{ width: "100%", background: "var(--ink)", color: "#fff", fontSize: 12, padding: "14px 8px", textDecoration: "none", borderColor: "#fff" }}>sign in with 𝕏 ▶</a>
          <div className="glass mono" style={{ fontSize: 8, lineHeight: 1.7, color: "#fff", background: "rgba(14,8,20,.78)", padding: "7px 8px" }}>
            use the account u want wrapped.<br />we can only read. we can&apos;t post or DM.
          </div>
        </div>
      </Stage>
    </main>
  );
}
