import { config } from "@/lib/server/config";

/** How to reach us: the public email if SUPPORT_EMAIL is set, and always the X account. */
export default function Support() {
  const x = <a href={`https://x.com/${config.supportX}`} target="_blank" rel="noopener noreferrer">@{config.supportX} on X</a>;
  if (!config.supportEmail) return x;
  return <><a href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a> or {x}</>;
}
