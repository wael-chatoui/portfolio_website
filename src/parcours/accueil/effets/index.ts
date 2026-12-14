import type { Parcours } from '@/parcours/types';
import { demarrerOuverture } from './ouverture';
import { demarrerRealisations } from './realisations';
import { demarrerSavoirFaire } from './savoirfaire';
import { demarrerProduits } from './produits';
import { demarrerFin } from './fin';

/** Strings the scene needs at run time (from the "accueil" messages). Templates keep {n}, {besoin}, {projet}. */
export type TextesOuverture = {
  ecranVeille: string;
  ecranSite: string;
  ecranOutil: string;
  annonce: string;
  /** Names of the project shown by each of the four needs, in scene order. */
  reals: string[];
  /** Domain shown in the screen chip for each standby site. */
  sites: Record<string, string>;
};

let courant: (() => void) | null = null;

/**
 * Starts the effect modules of the home (scene, list, end of page) on the server-rendered markup.
 * Returns the function that stops them. Safe to call twice: a previous instance is stopped first.
 */
export function demarrer(P: Parcours, textes: TextesOuverture): () => void {
  if (courant) courant();
  const arrets = [demarrerOuverture(P, textes), demarrerSavoirFaire(P), demarrerRealisations(P), demarrerProduits(P), demarrerFin(P)];
  const stop = () => {
    arrets.forEach((f) => f());
    if (courant === stop) courant = null;
  };
  courant = stop;
  return stop;
}
