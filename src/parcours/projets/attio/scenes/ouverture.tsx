import { getTranslations } from 'next-intl/server';
import EcranOutil from '@/parcours/accueil/ecrans';

/** Scene 1: the name, one sentence, and the tool itself (the screen of need 04 on the home page, final state, with its own illustration note). */
export default async function Ouverture() {
  const t = await getTranslations('projet-attio');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="ab-s1" data-scene data-theme="sombre" aria-labelledby="ab-h1">
      <div className="ab-s1-txt">
        <h1 className="ab-titre" id="ab-h1"><span>{titre[0]}</span> <span>{titre[1]}</span></h1>
        <p className="ab-phrase">{t('ouverture.phrase')}</p>
        <p className="pj-infos">
          <span>{t('ouverture.besoin')}</span>
          <span>{t('ouverture.etat')}</span>
        </p>
      </div>
      {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
      <div className="ab-ecran" id="ab-ecran" data-ecran suppressHydrationWarning><EcranOutil cle="04" /></div>
      <p className="etiquette ab-cue" aria-hidden="true">{t('ouverture.defiler')}</p>
    </section>
  );
}
