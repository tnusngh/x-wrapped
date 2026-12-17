"use client";

import { useState } from "react";
import { Corners, Disc, Stage, XStar } from "./kit";

export default function Landing({ mode, year, onSubmit, error, signIn = false }: { mode: "demo" | "x"; year: number; onSubmit: (u: string) => void; error?: string; signIn?: boolean }) {
  const [value, setValue] = useState("");
  return (
    <div className="h-svh w-full">
      <Stage bg={{ cls: "b-tech" }}>
        <span className="lab" style={{ position: "absolute", top: 16, left: 14 }}>VOL.01 · LIMITED PRESSING</span>
        {mode === "demo" && !signIn && <span className="lab" style={{ position: "absolute", top: 16, right: 14 }}>⚠ DEMO DATA</span>}
        <form
          className="page enter"
          style={{ paddingTop: signIn ? 34 : 30, gap: signIn ? 8 : undefined }}
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) onSubmit(value);
          }}
        >
          <div style={{ position: "relative" }}>
            <XStar size={signIn ? 54 : 70} style={{ position: "absolute", right: signIn ? -36 : -46, top: signIn ? -18 : -26 }} />
            <Disc size={signIn ? 84 : 118} />
          </div>
          <div className="lab" style={{ fontSize: 9, color: "var(--bone)" }}>welcome to</div>
          <h1 className="display chrome" style={{ fontSize: 34, marginTop: -6 }}>
            X<br />Wrapped
          </h1>
          <div className="gothic acidt" style={{ fontSize: 30, marginTop: -6 }}>{year}</div>
          {signIn && (
            <>
              {/* a plain link: the browser goes to X to approve, then comes back to /u/theirname */}
              <a className="btn" href="/api/auth/x/login" style={{ width: "100%", display: "block", textAlign: "center", textDecoration: "none" }}>
                Sign in with 𝕏 ▶
              </a>
              <p className="lab" style={{ fontSize: 7, marginTop: -3 }}>read-only · we log out right after</p>
            </>
          )}
          <label className="brk" style={{ width: "100%", border: "1.5px solid var(--chrome)", padding: 8, textAlign: "left", display: "block" }}>
            <span className="lab">{signIn ? "or peek at any @username" : "drop ur X username (or profile link)"}</span>
            {/* 16px input scaled down so phones don't zoom in when you tap it */}
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="@yourname"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Your X username or profile link"
              className="mono"
              style={{ display: "block", width: "143%", marginTop: 4, fontSize: 16, transform: "scale(.7)", transformOrigin: "left top", height: 22, marginBottom: -7, background: "transparent", border: 0, outline: "none", color: "var(--bone)" }}
            />
          </label>
          {error && (
            <p className="mono" style={{ fontSize: 9, color: "#ffb3a0", width: "100%", textAlign: "left", marginTop: -4 }}>
              ✕ {error}
            </p>
          )}
          <button className={signIn ? "btn ghost" : "btn"} style={{ width: "100%" }} type="submit">
            {signIn ? "Peek ▶" : "Press play ▶"}
          </button>
          {!signIn && <p className="lab" style={{ fontSize: 7, marginTop: -2 }}>no login. no cap. we only read public posts.</p>}
        </form>
        <Corners l="SERIAL XW-2026" r="▲ 33⅓ RPM" />
      </Stage>
    </div>
  );
}
