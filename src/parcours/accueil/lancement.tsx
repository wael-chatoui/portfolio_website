'use client';

import { useDemarrage } from '@/parcours/demarrage';
import type { TextesOuverture } from './effets/index';

// Fetch the effects chunk as soon as this module runs, not after hydration: it is a request the effect would
// otherwise only start once React has hydrated the whole page (one round trip later on a slow link).
if (typeof window !== 'undefined') void import('./effets/index');

/**
 * Starts the runtime and the home effects after hydration. Renders nothing.
 * `besoins`: the four need names (bar marker). `textes`: strings the scene needs (see effets/index.ts).
 */
export default function Lancement({ besoins, textes }: { besoins: string[]; textes: TextesOuverture }) {
  useDemarrage({ besoins }, async (P) => {
    const m = await import('./effets/index');
    return m.demarrer(P, textes);
  });
  return null;
}
