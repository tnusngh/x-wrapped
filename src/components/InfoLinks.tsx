import Link from "next/link";

// The pages every shop needs (Dodo Payments checks for them). Linked from the home page and from each other.
export const INFO = [
  ["/pricing", "price"],
  ["/terms", "terms"],
  ["/privacy", "privacy"],
  ["/refunds", "refunds"],
  ["/contact", "contact"],
] as const;

export default function InfoLinks({ className, style, linkStyle }: { className?: string; style?: React.CSSProperties; linkStyle?: React.CSSProperties }) {
  return (
    <nav aria-label="Price and policies" className={className} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", ...style }}>
      {INFO.map(([href, label]) => (
        <Link key={href} href={href} prefetch={false} style={linkStyle}>{label}</Link>
      ))}
    </nav>
  );
}
