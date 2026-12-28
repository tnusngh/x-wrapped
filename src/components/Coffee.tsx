// "Buy me a coffee" link. Shows only when NEXT_PUBLIC_COFFEE_URL is set (then redeploy).
// It is a separate page on purpose: Dodo Payments doesn't allow donations or tips.

const url = process.env.NEXT_PUBLIC_COFFEE_URL ?? "";
export const hasCoffee = /^https:\/\//.test(url);

export default function Coffee({ className, style }: { className?: string; style?: React.CSSProperties }) {
  if (!hasCoffee) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className} style={style}>
      ☕ buy me a coffee · from $1
    </a>
  );
}
