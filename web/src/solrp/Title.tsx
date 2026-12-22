// Card title in the SolRP style, all of it white (rp-szerver design/DESIGN.md 10.: the accent gradient
// is only on the main button).
export function CardTitle({ text, className }: { text: string; className?: string }) {
  return <span className={className}>{text}</span>;
}
