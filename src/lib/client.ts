// Browser side of the API: asks for a Wrapped and keeps checking back while the server builds it.
import type { Wrapped } from "./types";

export type Progress = "starting" | "building" | "queued";

export class WrappedError extends Error {}

export async function fetchWrapped(username: string, opts: { demo?: boolean; fresh?: boolean; onProgress?: (p: Progress) => void; signal?: AbortSignal } = {}): Promise<Wrapped> {
  const qs = `username=${encodeURIComponent(username)}${opts.demo ? "&demo=1" : ""}${opts.fresh ? `&fresh=${Date.now()}` : ""}`;
  const deadline = Date.now() + 3 * 60_000; // give up after 3 minutes
  let failures = 0;

  while (Date.now() < deadline) {
    let res: Response;
    try {
      res = await fetch(`/api/wrapped?${qs}`, { signal: opts.signal, cache: "no-store" });
    } catch (e) {
      if (opts.signal?.aborted) throw e;
      if (++failures > 5) throw new WrappedError("Can't reach our servers. Check your connection and try again.");
      await wait(1500 * failures);
      continue;
    }
    const body = await res.json().catch(() => ({}));

    if (res.status === 200) return body as Wrapped;
    if (res.status === 202) {
      opts.onProgress?.(body.queued ? "queued" : "building");
      await wait((body.retryAfter ?? 1.5) * 1000);
      continue;
    }
    // Busy servers or a short rate limit: wait and try again a few times before telling the user.
    if ((res.status === 503 && body.status !== "waitlist") || (res.status === 429 && body.retryAfter <= 10)) {
      if (++failures > 6) throw new WrappedError(body.error ?? "Our servers are busy. Try again in a minute.");
      await wait(Math.min(10, body.retryAfter ?? 2) * 1000);
      continue;
    }
    throw new WrappedError(body.error ?? "Something went wrong.");
  }
  throw new WrappedError("This one is taking too long. Try again in a minute.");
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
