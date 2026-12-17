import type { Parcours } from '@/parcours/types';
import { demarrerArrivee } from './arrivee';
import { demarrerPorte } from './porte';
import { demarrerOuverture } from './ouverture';
import { demarrerRealisations } from './realisations';
import { demarrerSavoirFaire } from './savoirfaire';
import { demarrerProduits } from './produits';
import { demarrerFin } from './fin';
import { demarrerFrein } from './frein';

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

/** What the arrival and the dark room tell each other (see effets/arrivee.ts). */
type Relais = {
  couvre: boolean;
  ecran: { x: number; y: number; w: number; h: number } | null;
  mesure: (() => void) | null;
  decouvre: (() => void) | null;
};

let courant: (() => void) | null = null;

/**
 * Starts the effect modules of the home (arrival, scene, list, end of page) on the server-rendered markup.
 * Returns the function that stops them. Safe to call twice: a previous instance is stopped first.
 */
export function demarrer(P: Parcours, textes: TextesOuverture): () => void {
  if (courant) courant();
  const relais: Relais = { couvre: false, ecran: null, mesure: null, decouvre: null };
  // The room first: the arrival ends in its screen, so it needs the room's measurements.
  const arrets = [demarrerOuverture(P, textes, relais), demarrerArrivee(P, relais), demarrerPorte(), demarrerSavoirFaire(P), demarrerRealisations(P), demarrerProduits(P), demarrerFin(P), demarrerFrein(P)];
  const stop = () => {
    arrets.forEach((f) => f());
    if (courant === stop) courant = null;
  };
  courant = stop;
  return stop;
}
