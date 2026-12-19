import { getTranslations } from 'next-intl/server';
import EcranOutil from '@/parcours/accueil/ecrans';

/** Scene 1: the name, one sentence, and the tool itself (the screen of need 01 on the home page, final state, with its own illustration note). */
export default async function Ouverture() {
  const t = await getTranslations('projet-leads');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="lg-s1" data-scene data-theme="sombre" aria-labelledby="lg-h1">
      <div className="lg-s1-txt">
        <h1 className="lg-titre" id="lg-h1"><span>{titre[0]}</span> <span>{titre[1]}</span> <span>{titre[2]}</span></h1>
        <p className="lg-phrase">{t('ouverture.phrase')}</p>
        <p className="pj-infos">
          <span>{t('ouverture.besoin')}</span>
          <span>{t('ouverture.etat')}</span>
        </p>
      </div>
      {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
      <div className="lg-ecran" id="lg-ecran" data-ecran suppressHydrationWarning><EcranOutil cle="01" premier /></div>
      <p className="etiquette lg-cue" aria-hidden="true">{t('ouverture.defiler')}</p>
    </section>
  );
}
