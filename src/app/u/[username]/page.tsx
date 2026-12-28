import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import App from "@/components/App";
import { dataMode, payOptions, signInEnabled, WRAPPED_YEAR } from "@/lib/data";

// /u/username: the link people share. Same app as the home page (it reads the name from the URL),
// plus per-person link previews so the link shows a card on X, WhatsApp, Facebook, iMessage…

const VALID = /^[A-Za-z0-9_]{1,15}$/;

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const raw = decodeURIComponent((await params).username);
  const name = VALID.test(raw) ? raw : "someone";
  const title = `@${name}'s ${WRAPPED_YEAR} on X, remastered · X Wrapped`;
  const description = `see what @${name} got xposed for: hours on X, word of the year, the post that ATE, ride or dies. get urs 💿`;
  const image = { url: `/api/og/${encodeURIComponent(name)}`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    openGraph: { title, description, images: [image], type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

// Tells Next.js the per-person metadata above is meant to run at request time; renders nothing.
async function Connection() {
  await connection();
  return null;
}

export default function SharedPage() {
  return (
    <>
      <App mode={dataMode()} year={WRAPPED_YEAR} signIn={signInEnabled()} pay={payOptions()} />
      <Suspense fallback={null}>
        <Connection />
      </Suspense>
    </>
  );
}
