import type { Metadata } from "next";
import Paid from "@/components/Paid";

export const metadata: Metadata = { title: "Paid ✓ · X Wrapped", robots: { index: false } };

// Only a friendly step between paying and the X login. It proves nothing: the login callback checks the order itself.
export default function Page() {
  return <Paid />;
}
