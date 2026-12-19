import { getTranslations } from 'next-intl/server';
import Apercu from '../apercu';

/** Scene 1: the name, one sentence, the facts, and the tool the sentence describes. */
export default async function Ouverture() {
  const t = await getTranslations('projet-miria');
  const infos = [...(t.raw('ouverture.infos') as string[]), t('outil.illustration')];
  return (
    <section id="ouverture" className="mi-s1" data-scene data-theme="sombre" aria-labelledby="mi-h1">
      <div className="mi-s1-txt">
        <h1 className="mi-titre" id="mi-h1">{t('ouverture.titre')}</h1>
        <p className="mi-lede">{t('ouverture.lede')}</p>
        <p className="pj-infos">{infos.map((l) => <span key={l}>{l}</span>)}</p>
      </div>
      {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
      <div className="mi-ecran" id="mi-ecran" data-ecran role="img" aria-label={t('ouverture.image')} suppressHydrationWarning><Apercu /></div>
      <p className="etiquette mi-cue" aria-hidden="true">{t('ouverture.defiler')}</p>
    </section>
  );
}
