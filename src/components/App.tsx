"use client";

import { useEffect, useState } from "react";
import type { Wrapped } from "@/lib/types";
import type { PayOptions } from "@/lib/server/config";
import { fetchWrapped, type Progress } from "@/lib/client";
import Landing from "./Landing";
import Loading from "./Loading";
import Story from "./Story";

type State = { step: "home" } | { step: "loading"; username: string; progress: Progress } | { step: "done"; data: Wrapped } | { step: "error"; message: string };

// Messages for /?signin=… (where the X login sends people when something didn't work out).
const SIGNIN_MSG: Record<string, string> = {
  cancelled: "u backed out of the X login. no worries, try again whenever.",
  expired: "that login took too long. tap sign in again.",
  failed: "X didn't let us in that time. try again in a sec.",
  private: "ur account is private 🔒 make it public and tap sign in again. if u paid, it's saved.",
  waitlist: "we're full for this month 😭 check back soon, we open more spots regularly.",
  busy: "too many people pressing play rn. try again in 2 min. if u paid, it's saved.",
  needpay: "no paid order found for that X account. grab urs below, or tap “already paid”.",
  unpaid: "payment isn't confirmed yet. if money left ur account, wait a min and tap “already paid”.",
  noorder: "can't find a payment on this device. open the link from the browser u paid in.",
  paycheck: "can't reach the payment company rn. ur money is safe, tap “already paid” in a min.",
  payfail: "checkout didn't open. u weren't charged, try again in a sec.",
  off: "real Wrappeds aren't open yet. peek at a demo for now.",
};

export default function App({ mode, year, signIn = false, pay = null }: { mode: Wrapped["mode"]; year: number; signIn?: boolean; pay?: PayOptions | null }) {
  const [state, setState] = useState<State>({ step: "home" });

  async function run(raw: string, fresh = false) {
    // Accepts a profile link (https://x.com/name, x.com/name, twitter.com/name) or a plain @name.
    const username = raw
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/^(www\.|mobile\.)?(x|twitter)\.com\//i, "")
      .replace(/^@/, "")
      .split(/[/?#]/)[0];
    if (!username) return;
    setState({ step: "loading", username, progress: "starting" });
    const slide = new URLSearchParams(window.location.search).get("slide"); // kept for Story (?slide=N)
    window.history.replaceState(null, "", `/u/${encodeURIComponent(username)}${slide ? `?slide=${slide}` : ""}`);
    try {
      const [data] = await Promise.all([
        fetchWrapped(username, { fresh, onProgress: (progress) => setState({ step: "loading", username, progress }) }),
        new Promise((r) => setTimeout(r, 2200)), // let the loading animation breathe
      ]);
      setState({ step: "done", data });
    } catch (e) {
      setState({ step: "error", message: e instanceof Error ? e.message : "Something went wrong." });
    }
  }

  function reset() {
    window.history.replaceState(null, "", "/");
    setState({ step: "home" });
  }

  // Shared links look like /u/username (or the older /?u=username): open straight into that Wrapped.
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const msg = qs.get("signin");
    if (msg) {
      window.history.replaceState(null, "", "/");
      const t = setTimeout(() => setState({ step: "error", message: SIGNIN_MSG[msg] ?? SIGNIN_MSG.failed }));
      return () => clearTimeout(t);
    }
    const u = window.location.pathname.match(/^\/u\/([^/?#]+)/)?.[1] ?? qs.get("u");
    if (!u) return;
    const t = setTimeout(() => run(decodeURIComponent(u), qs.has("fresh"))); // deferred so React's dev double-mount doesn't fetch twice
    return () => clearTimeout(t);
  }, []);

  return (
    <main>
      {state.step === "home" && <Landing mode={mode} year={year} signIn={signIn} pay={pay} onSubmit={(u) => run(u)} />}
      {state.step === "error" && <Landing mode={mode} year={year} signIn={signIn} pay={pay} onSubmit={(u) => run(u)} error={state.message} />}
      {state.step === "loading" && <Loading username={state.username} progress={state.progress} />}
      {state.step === "done" && <Story data={state.data} onReset={reset} />}
    </main>
  );
}
