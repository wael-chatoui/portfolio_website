import type { CSSProperties } from 'react';

const HAUTEURS = [0.2, 0.34, 0.24, 0.56, 0.4, 0.82, 0.6, 1];

/** The microphone on the desk: the way into the tool. */
export function Micro() {
  return (
    <svg className="bb-micro" viewBox="0 0 64 190" aria-hidden="true" focusable="false">
      <path className="pied" d="M32 92V178" />
      <path className="etrier" d="M6 46V64a26 26 0 0 0 52 0V46" />
      <rect className="socle" x="6" y="175" width="52" height="12" rx="4" />
      <rect className="capsule" x="13" y="3" width="38" height="78" rx="19" />
      <path className="grille" d="M20 26H44M18 38H46M18 50H46" />
    </svg>
  );
}

/**
 * A voice, as plain bars. `de`: the side it comes from (the bars grow towards the other one).
 * Amber for the person who asks, blue for the assistant; --e (0 to 1, main.ts) is its loudness.
 */
export function Onde({ qui, de }: { qui: 'vous' | 'assistant'; de: 'gauche' | 'droite' }) {
  const h = de === 'gauche' ? HAUTEURS : [...HAUTEURS].reverse();
  return <span className={`bb-onde bb-onde-${qui}`} aria-hidden="true">{h.map((v) => <i key={v} style={{ '--h': v } as CSSProperties} />)}</span>;
}
