import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { entier } from './entier';

/** Scene 1: name, one sentence, facts, and the home page of the site. The pavilion below belongs to the pinned valley. */
export default async function Ouverture() {
  const t = await getTranslations('projet-phoenix');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="pj-piste ph-s1" data-scene data-theme="sombre" aria-labelledby="ph-h1">
      <div className="pj-calque">
        <div className="ph-s1-txt">
          <h1 className="ph-titre" id="ph-h1">{titre[0]} <span>{titre[1]}</span></h1>
          <p className="ph-lede">{entier(t('ouverture.lede'))}</p>
          <p className="pj-infos"><span>{t('ouverture.besoin')}</span><span>{t('ouverture.enLigne')}</span><span>{t('ouverture.illustration')}</span></p>
        </div>
        {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
        <div className="ph-ecran" id="ph-ecran" data-ecran suppressHydrationWarning>
          <Image src="/parcours/projects/phoenix/hero-accueil.jpg" width={1800} height={1125} alt={t('ouverture.capture')} sizes="(max-width: 899px) 92vw, 54vw" loading="eager" fetchPriority="high" decoding="async" />
        </div>
      </div>
    </section>
  );
}
