"use client";

import { useEffect, useState } from "react";
import type { Wrapped } from "@/lib/types";
import { fetchWrapped, type Progress } from "@/lib/client";
import Landing from "./Landing";
import Loading from "./Loading";
import Story from "./Story";

type State = { step: "home" } | { step: "loading"; username: string; progress: Progress } | { step: "done"; data: Wrapped } | { step: "error"; message: string };

export default function App({ mode, year }: { mode: Wrapped["mode"]; year: number }) {
  const [state, setState] = useState<State>({ step: "home" });

  async function run(raw: string) {
    // Accepts a profile link (https://x.com/name, x.com/name, twitter.com/name) or a plain @name.
    const username = raw
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/^(www\.|mobile\.)?(x|twitter)\.com\//i, "")
      .replace(/^@/, "")
      .split(/[/?#]/)[0];
    if (!username) return;
    setState({ step: "loading", username, progress: "starting" });
    window.history.replaceState(null, "", `/u/${encodeURIComponent(username)}`);
    try {
      const [data] = await Promise.all([
        fetchWrapped(username, { onProgress: (progress) => setState({ step: "loading", username, progress }) }),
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
    const u = window.location.pathname.match(/^\/u\/([^/?#]+)/)?.[1] ?? new URLSearchParams(window.location.search).get("u");
    if (!u) return;
    const t = setTimeout(() => run(u)); // deferred so React's dev double-mount doesn't fetch twice
    return () => clearTimeout(t);
  }, []);

  return (
    <main>
      {state.step === "home" && <Landing mode={mode} year={year} onSubmit={run} />}
      {state.step === "error" && <Landing mode={mode} year={year} onSubmit={run} error={state.message} />}
      {state.step === "loading" && <Loading username={state.username} progress={state.progress} />}
      {state.step === "done" && <Story data={state.data} onReset={reset} />}
    </main>
  );
}
