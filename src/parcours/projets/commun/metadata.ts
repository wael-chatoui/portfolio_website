import type { Viewport } from 'next';
import { getTranslations } from 'next-intl/server';
import { metadonnees } from '@/parcours/metadata';

/**
 * generateMetadata of a presentation: title and description come from the "projet-<slug>" messages (keys meta.titre, meta.description).
 *   export const generateMetadata = () => metadonneesProjet('notifai');
 */
export async function metadonneesProjet(slug: string) {
  const t = await getTranslations(`projet-${slug}`);
  return metadonnees({ titre: t('meta.titre'), description: t('meta.description'), chemin: `/projets/${slug}`, image: slug });
}

/** Per-page theme-color (the browser bar colour), e.g. export const viewport = viewportProjet('#0a0914'). */
export function viewportProjet(couleur: string): Viewport {
  return { themeColor: couleur };
}
