'use client';

import { useDemarrage } from '@/parcours/demarrage';

/** Starts the shared runtime (socle + projet) then the Screen AI Copilot effect module, after hydration. */
export default function Effets({ besoins }: { besoins: string[] }) {
  useDemarrage({ besoins, projet: true }, async (P) => {
    const m = await import('./main');
    return m.demarrer(P);
  });
  return null;
}
