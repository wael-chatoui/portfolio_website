import type { CSSProperties } from 'react';

/** Inline custom property (--i, --k, --v, --w). */
export const vars = (o: Record<string, string | number>) => o as CSSProperties;

/** One flap letter of the scoreboard; i is its index in the cascade of the opening. */
export function Tuile({ c, i, p }: { c: string; i: number; p?: boolean }) {
  return (
    <span className={p ? 'fs-tu fs-tu-p' : 'fs-tu'} style={vars({ '--i': i })}>
      <span>{c}</span>
    </span>
  );
}

function Mat({ cls, lampes }: { cls: string; lampes: number }) {
  return (
    <div className={`fs-mat ${cls}`}>
      <div className="fs-lampes">{Array.from({ length: lampes }, (_, i) => <i key={i} />)}</div>
      <i className="fs-mast" />
    </div>
  );
}

/** The stadium in the dark (sky, grass, beams, floodlight masts, stands). Full: scene 1 (four masts); light: scenes 2 and 3. */
export function Monde({ complet }: { complet?: boolean }) {
  return (
    <div className={complet ? 'fs-monde' : 'fs-monde fs-monde-v'} aria-hidden="true">
      <div className="fs-ciel" />
      <div className="fs-gazon" />
      <i className="fs-fx fs-fx-g" /><i className="fs-fx fs-fx-d" />
      {complet ? <><i className="fs-fx fs-fx-gl" /><i className="fs-fx fs-fx-dl" /></> : null}
      <Mat cls="fs-mat-g" lampes={12} />
      <Mat cls="fs-mat-d" lampes={12} />
      {complet ? <><Mat cls="fs-mat-gl" lampes={6} /><Mat cls="fs-mat-dl" lampes={6} /></> : null}
      <div className="fs-gradins"><i className="fs-gr-g" /><i className="fs-gr-d" /></div>
    </div>
  );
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
