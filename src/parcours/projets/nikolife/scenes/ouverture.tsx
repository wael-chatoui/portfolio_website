import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Voiture } from '../voitures';

/** Scene 1: name, one sentence, facts, and the home page of the site. The car below is drawn by the pinned garage, or here when nothing pins. */
export default async function Ouverture() {
  const t = await getTranslations('projet-nikolife');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="pj-piste nk-s1" data-scene data-theme="sombre" aria-labelledby="nk-h1">
      <div className="pj-calque">
        <div className="nk-s1-txt">
          <h1 className="nk-titre" id="nk-h1">{titre[0]} <span>{titre[1]}</span></h1>
          <p className="nk-lede">{t('ouverture.lede')}</p>
          <p className="pj-infos"><span>{t('ouverture.enLigne')}</span><span>{t('ouverture.illustration')}</span></p>
        </div>
        {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
        <div className="nk-ecran" id="nk-ecran" data-ecran suppressHydrationWarning>
          <Image src="/parcours/projects/nikolife.jpg" width={1440} height={900} alt={t('ouverture.capture')} sizes="(max-width: 899px) 92vw, 54vw" loading="eager" fetchPriority="high" decoding="async" />
        </div>
        <Voiture className="nk-s1-voit" n={5} />
      </div>
    </section>
  );
}
