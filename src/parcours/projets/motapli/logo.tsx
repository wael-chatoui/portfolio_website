/** Motapli mark: a rounded pink square holding a translation glyph, drawn here (no image). */
export default function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" fill="#FF69B4" />
      <g fill="none" stroke="#8a1a55" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12h11M14.5 9.5V12M11 12.5c1.2 4.2 4.2 7 8.2 8M18 12.5c-1 4-3.6 6.8-7.6 8.6" />
        <path d="M21.5 30l4.3-11 4.3 11M23 26h5.6" />
      </g>
    </svg>
  );
}

/** The red hand-drawn strike used on the crossed-out word (path length 1: dash animated by --r). */
export function Rature() {
  return (
    <svg className="mp-rature" viewBox="0 0 100 20" aria-hidden="true" focusable="false">
      <path pathLength="1" d="M-2 13 C 16 5, 34 17, 52 9 S 84 14, 102 5" />
    </svg>
  );
}

export function Coche({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path pathLength="1" d="M3.5 12.8 9.4 18.6 20.5 5.4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
