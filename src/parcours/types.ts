// Types of the browser globals shared by the imperative parcours modules.

export type Besoin = { n: string; nom: string; rgb: string };

export type Etat = { y: number; vh: number; vw: number };

export type Parcours = {
  __socle: true;
  reduced: boolean;
  en: boolean;
  clamp: (v: number, a?: number, b?: number) => number;
  lerp: (a: number, b: number, t: number) => number;
  smooth: (t: number) => number;
  on: (fn: (s: Etat) => void) => () => void;
  refresh: () => void;
  prog: (el: HTMLElement) => number;
  besoins: Besoin[];
  barre: HTMLElement | null;
  repere: { liens: HTMLAnchorElement[]; set: (index: number, p?: number) => void };
  /** CSS font-family stack of --disp, --sans or --mono (real next/font family names, usable in canvas ctx.font). */
  police: (nom: 'disp' | 'sans' | 'mono') => string;
  aller: (cible: string | Element | null, instant?: boolean) => Element | null;
};

export type Projet = {
  pinned: boolean;
  seg: (a: number, b: number, v: number) => number;
  sm: (a: number, b: number, v: number) => number;
  put: (el: HTMLElement, k: string, v: string) => void;
  scenes: HTMLElement[];
};

export type Transition = {
  prete: Promise<void>;
  retour: boolean;
  restaure: boolean;
  duree: number;
};

declare global {
  interface Window {
    PARCOURS?: Parcours;
    PROJET?: Projet;
    TRANSITION?: Transition;
  }
}
