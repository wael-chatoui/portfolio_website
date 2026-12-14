'use client';

import { useDemarrage } from '@/parcours/demarrage';

/** Starts the shared runtime (socle + projet) then the Niko' Life Rent effect module, after hydration. */
export default function Effets({ besoins, flotte }: { besoins: string[]; flotte: string[] }) {
  useDemarrage({ besoins, projet: true }, async (P) => {
    const m = await import('./main');
    return m.demarrer(P, flotte);
  });
  return null;
}
