import type { CSSProperties } from 'react';

/** Small drawings shared by the screens: document, conversation, subscription, microphone, check mark, the portrait of the expert, the sound of a voice. */
const trait = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3 } as const;

export const IconeDoc = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3M5.5 8h5M5.5 10.5h5" {...trait} /></svg>
);
export const IconeBulle = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12v7H8l-3 2.5v-2.5H2z" strokeLinejoin="round" {...trait} /></svg>
);
export const IconeCarte = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.8" y="3.5" width="12.4" height="9" rx="1.6" {...trait} /><path d="M1.8 6.6h12.4M4 10h3" {...trait} /></svg>
);
export const IconeMicro = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3" fill="currentColor" /><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
);
export const IconeCoche = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8.5l3.6 3.6 7.4-8.2" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg>
);
export const Avatar = () => (
  <svg className="mi-av" viewBox="0 0 66 78" aria-hidden="true">
    <path d="M0 33a33 33 0 0 1 66 0v38a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" fill="#0b63d8" />
    <path d="M10 78c0-15 9-23 23-23s23 8 23 23zM33 20a14 14 0 0 1 0 28 14 14 0 0 1 0-28z" fill="#cfe0ff" />
  </svg>
);

const BARRES = [0.3, 0.55, 0.8, 0.45, 0.9, 0.6, 0.35, 0.75, 1, 0.5, 0.7, 0.4, 0.85, 0.6, 0.3, 0.65, 0.95, 0.5, 0.4, 0.8, 0.55, 0.7, 0.35, 0.6, 0.45, 0.3];
/** One bar per value, from 0 to 1. Their common level is --lv (miria.css). */
export const Onde = () => (
  <div className="mi-bars">{BARRES.map((b, i) => <i key={i} style={{ '--b': b } as CSSProperties} />)}</div>
);
