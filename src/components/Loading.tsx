"use client";

import { useEffect, useState } from "react";
import type { Progress } from "@/lib/client";
import { Disc, Stage } from "./kit";

const LINES = [
  "ripping ur timeline to CD (respectfully)",
  "counting ur ratios. there are… several",
  "reading ur 3am posts. no comment",
  "finding out who's lowkey obsessed w/ u",
  "pressing the vinyl. it's giving remastered",
];

export default function Loading({ username, progress = "starting" }: { username: string; progress?: Progress }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % LINES.length), 1400);
    return () => clearInterval(t);
  }, []);
  const pct = [18, 37, 58, 76, 91][i];

  return (
    <div className="h-svh w-full">
      <Stage bg={{ tex: "neon" }}>
        <div className="page">
          <Disc size={150} spin="spin-fast" />
          <div className="glass">
            <div className="mono" style={{ fontSize: 11, letterSpacing: ".12em", color: "#fff" }}>RIPPING TRACK {String(i + 3).padStart(2, "0")}/15…</div>
            <div style={{ height: 6, border: "1px solid rgba(255,255,255,.7)", margin: "8px 0" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: "#fff", transition: "width 1.2s" }} />
            </div>
            <div className="lab" style={{ fontSize: 8, color: "#e8e8ee" }}>@{username} · {LINES[i]}</div>
            {progress === "queued" && <div className="lab" style={{ fontSize: 8, color: "#fff", marginTop: 6 }}>ur in the queue, the whole timeline is here rn. hang tight ✦</div>}
          </div>
        </div>
      </Stage>
    </div>
  );
}
