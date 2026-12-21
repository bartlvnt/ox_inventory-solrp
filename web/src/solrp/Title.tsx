// Card title in the SolRP style: the last word in the accent gradient (DESIGN.md rule 5).
// A one-word title stays white.
export function AccentTitle({ text, className }: { text: string; className?: string }) {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <span className={className}>{text}</span>;
  const last = words.pop();
  return (
    <span className={className}>
      {words.join(' ')} <span className="accent-text">{last}</span>
    </span>
  );
}
