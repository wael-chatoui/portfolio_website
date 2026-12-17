import type { ComponentType } from 'react';
import { getTranslations } from 'next-intl/server';
import { BarreProjet } from '@/parcours/composants/barre';
import FinDePage from '@/parcours/composants/fin-de-page';
import './entree.css';

type Props = {
  /** Slug of the project: /projets/<slug>. Feeds the back link (/#project-<slug>) of the bar. */
  slug: string;
  /** Need number (1-4) the project belongs to: colours the five scenes marker. */
  besoin: 1 | 2 | 3 | 4;
  /** The project's client component (src/parcours/projets/<slug>/effets.tsx): receives the four need names. */
  Effets: ComponentType<{ besoins: string[] }>;
  /** id of an element that exists late in the page: the first paint waits for it (link rel=expect). */
  attendre: string;
  /** Label of the back link of the bar when the project is not listed under "Réalisations" (e.g. "Produits"). */
  retour?: string;
  /** Optional labels of the scenes marker that replace the shared ones (e.g. own products: livre = "Ce qui existe"). */
  scenes?: Partial<Record<'ouverture' | 'besoin' | 'outil' | 'livre' | 'suite', string>>;
  children: React.ReactNode;
};

/**
 * Shell of a presentation: top bar, <main id="contenu"> holding the scenes, effect starter, end-of-page marker.
 * The classes the prototype put on <body> (pj, nf...) are not set here (body belongs to the root layout):
 * the page theme is carried by html[data-projet="<slug>"], set before first paint by the head script.
 * Write body-level CSS as `html[data-projet="<slug>"] body{...}`.
 */
export default async function PageProjet({ slug, besoin, Effets, attendre, retour, scenes, children }: Props) {
  const p = await getTranslations('parcours');
  const besoins = [1, 2, 3, 4].map((n) => p(`besoins.${n}`));
  return (
    <>
      <BarreProjet slug={slug} besoin={besoin} retour={retour} scenes={scenes} />
      <main id="contenu">{children}</main>
      <Effets besoins={besoins} />
      <FinDePage id={attendre} marqueur={false} />
    </>
  );
}
