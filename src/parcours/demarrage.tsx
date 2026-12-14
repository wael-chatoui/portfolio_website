'use client';

import { useEffect } from 'react';
import { demarrerSocle } from './socle';
import { demarrerProjet } from './projet';
import type { Parcours } from './types';

type Options = {
  /** The four need names (from the "parcours" messages), index 0-3. Feeds PARCOURS.besoins[i].nom. */
  besoins: string[];
  /** True on a project presentation: also starts the shared PROJET module (bar marker, text ring). */
  projet?: boolean;
};

type Suite = (P: Parcours) => void | (() => void) | Promise<void | (() => void)>;

/**
 * Starts the shared runtime after hydration, in order: socle, then projet (if asked), then `suite`.
 * `suite` is where a page starts its own effect module; it may return a cleanup (sync or in a promise).
 * Everything is idempotent: React StrictMode runs the effect twice in dev, so a module started in `suite`
 * must be restartable (remove what it adds in its cleanup). Options and `suite` are read once at mount.
 */
export function useDemarrage(options: Options, suite?: Suite) {
  useEffect(() => {
    let vivant = true;
    let arret: void | (() => void);
    const P = demarrerSocle(options.besoins);
    if (options.projet) demarrerProjet();
    if (suite) {
      void Promise.resolve(suite(P)).then((fin) => {
        if (vivant) arret = fin;
        else if (fin) fin();
      });
    }
    return () => {
      vivant = false;
      if (arret) arret();
    };
    // Mount only: the props never change on a server-rendered page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Ready-made client component for a page that only needs the shared runtime. */
export default function Parcours(options: Options) {
  useDemarrage(options);
  return null;
}
