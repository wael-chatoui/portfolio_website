import { getTranslations } from 'next-intl/server';

/** The city behind scenes 2 and 3: one canvas, pinned by leads.css for the whole length of .lg-monde and drawn by main.ts (data-doublon is written on the map). */
export default async function Ville() {
  const t = await getTranslations('projet-leads');
  return <div className="lg-fond" aria-hidden="true"><canvas className="lg-cv" id="lg-cv" data-doublon={t('outil.doublon')} /></div>;
}
