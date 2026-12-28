import type { Metadata } from "next";
import Support from "@/components/Support";

export const metadata: Metadata = { title: "Privacy · X Wrapped", description: "What X Wrapped reads, keeps and deletes." };

const UPDATED = "28 December 2026";

export default function Privacy() {
  return (
    <>
      <h1>Privacy</h1>
      <p>The short version: we read your posts once to make your recap, keep only the recap, and never sell your data.</p>
      <h2>What we read when you sign in with X</h2>
      <ul>
        <li>Your public profile: name, username, picture and follower counts.</li>
        <li>Your latest posts, and the latest posts that mention you.</li>
      </ul>
      <p>We never see your X password, and we ask only for permission to read. We use that permission to make your recap and then ask X to cancel it.</p>
      <h2>What we keep</h2>
      <ul>
        <li><b>Your recap:</b> the numbers, the few posts it shows, and the names and pictures of people who appear in it. We don&apos;t keep the rest of the posts we read.</li>
        <li><b>Your order, if you paid:</b> the amount, the date and which X account it was used for. We never see your card or UPI details.</li>
        <li><b>Usernames typed into the demo,</b> with the made-up result.</li>
      </ul>
      <p>We keep these until you ask us to delete them, unless the law says we must keep payment records longer.</p>
      <h2>Your recap page is public</h2>
      <p>Anyone with your link, or who types your username, can open it. If you don&apos;t want that, ask us to delete it.</p>
      <h2>Cookies</h2>
      <p>Two small cookies: one for the X sign-in, and one that remembers your payment for 60 days so you don&apos;t pay twice. No ads and no tracking cookies.</p>
      <h2>Who helps us run this</h2>
      <ul>
        <li>Vercel hosts the site and keeps technical logs, such as IP addresses.</li>
        <li>Neon stores recaps and orders. Upstash keeps short-lived copies, and uses IP addresses to stop spam.</li>
        <li>Dodo Payments takes payments. X provides the posts, and pictures in a recap load straight from X.</li>
      </ul>
      <p>They may handle data in other countries. We don&apos;t sell or rent your data to anyone.</p>
      <h2>Delete or see your data</h2>
      <p>Contact <Support /> with your X username. We may ask you to message from that X account, so nobody else can delete your recap. If you appear in someone else&apos;s recap and want to be removed, tell us that too.</p>
      <p className="when">Updated {UPDATED}</p>
    </>
  );
}
