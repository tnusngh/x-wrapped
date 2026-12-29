"use client";

import { useSyncExternalStore } from "react";

// Which price to show first: ₹ if the visitor's clock is set to India, $ otherwise.
const noSub = () => () => {};
const inIndia = () => /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone);
export const useCurrency = (): "INR" | "USD" => (useSyncExternalStore(noSub, inIndia, () => false) ? "INR" : "USD");
