'use client';

import { useDemarrage } from '@/parcours/demarrage';
import type { Vehicule } from './main';

/** Starts the shared runtime (socle + projet) then the Niko' Life Rent effect module, after hydration. */
export default function Effets({ besoins, flotte }: { besoins: string[]; flotte: Vehicule[] }) {
  useDemarrage({ besoins, projet: true }, async (P) => {
    const m = await import('./main');
    return m.demarrer(P, flotte);
  });
  return null;
}
