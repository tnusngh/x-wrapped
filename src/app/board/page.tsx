import type { Metadata } from "next";
import Board from "@/components/Board";

export const metadata: Metadata = { title: "X Wrapped — design board", robots: { index: false } };

// /board — every screen of the app on one page, for design review.
export default function BoardPage() {
  return <Board />;
}
