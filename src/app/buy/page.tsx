import type { Metadata } from "next";
import Buy from "@/components/Buy";
import { config, payOptions } from "@/lib/server/config";

export const metadata: Metadata = { title: "Get ur real one · X Wrapped", description: "Ur real 2026 on X, pressed onto a CD. One payment, no subscription." };

export default function Page() {
  const open = payOptions();
  // Not taking money yet? Still show the page and the planned prices, with the button off.
  return <Buy open={!!open} prices={open ?? { INR: `₹${config.priceInr}`, USD: `$${config.priceUsd}` }} posts={config.paidPosts.own + config.paidPosts.mentions} />;
}
