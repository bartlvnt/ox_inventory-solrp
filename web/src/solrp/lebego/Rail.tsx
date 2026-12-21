// SolRP "Lebegő": the icon row at the top of every big centred menu (DESIGN.md 8.). The same
// six icons as in szn_menus; here only the inventory one is lit (display only: the others are
// other resources' menus).
const ICONS: Record<string, string> = {
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  car: 'M3 13l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v5h-3v-2H6v2H3zM3 13h18M7 16h.01M17 16h.01',
  shirt: 'M8 4l4 2 4-2 4 4-3 3v9H7v-9L4 8z',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 6',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.8-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.8H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.8-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.8 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.8H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
};

export function Rail({ active }: { active: keyof typeof ICONS }) {
  return (
    <nav className="leb-rail" aria-hidden="true">
      {Object.entries(ICONS).map(([name, d]) => (
        <span key={name} className={`leb-rail-icon ${name === active ? 'on' : ''}`}>
          <svg viewBox="0 0 24 24">
            <path d={d} />
          </svg>
        </span>
      ))}
    </nav>
  );
}
