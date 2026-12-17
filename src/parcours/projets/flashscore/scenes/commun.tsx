import type { CSSProperties } from 'react';

/** Inline custom property (--i, --k, --v). */
export const vars = (o: Record<string, string | number>) => o as CSSProperties;

/** One flap letter of the scoreboard; i is its index in the cascade of the opening. */
export function Tuile({ c, i }: { c: string; i: number }) {
  return <span className="fs-tu" style={vars({ '--i': i })}><span>{c}</span></span>;
}

export type Match = { heure: string; a: string; b: string; ca: string; cb: string };

/** The six fictional fixtures (times, teams, codes) and their numbers: 3 sets, 4 sets, 5 sets for team A, team B, head-to-head. */
export const CHIFFRES = [
  [4, 3, 2, 2, 5, 3, 1, 2, 0],
  [5, 2, 1, 3, 3, 2, 2, 0, 1],
  [3, 4, 3, 6, 1, 1, 0, 2, 1],
  [2, 5, 2, 4, 2, 2, 1, 1, 1],
  [4, 2, 3, 3, 4, 1, 2, 1, 0],
  [3, 3, 2, 5, 2, 1, 1, 0, 2],
];

/** The nine bars of one fixture, in three groups: team A, team B, head-to-head. */
export function Barres({ k }: { k: number }) {
  return (
    <span className="fs-grs">
      {[0, 3, 6].map((g) => (
        <span className="fs-gr" key={g}>{CHIFFRES[k].slice(g, g + 3).map((v, i) => <i key={i} style={vars({ '--v': v })} />)}</span>
      ))}
    </span>
  );
}
