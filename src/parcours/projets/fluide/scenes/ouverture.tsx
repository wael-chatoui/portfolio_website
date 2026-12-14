import { getTranslations } from 'next-intl/server';
import Carte from '../carte';

/** Scene 1: title and lede; the static card lies below in flat mode. */
export default async function Ouverture() {
  const t = await getTranslations('projet-fluide');
  return (
    <section id="ouverture" className="pj-piste fl-s1" data-scene data-theme="sombre" aria-labelledby="fl-h1">
      <div className="pj-calque">
        <div className="fl-s1-txt">
          <p className="etiquette fl-k">{t('ouverture.kicker')}</p>
          <h1 className="fl-titre" id="fl-h1">{t('ouverture.titre').replace('.', '')}<span className="fl-point">.</span></h1>
          <p className="fl-lede">{t('ouverture.lede')}</p>
          <ul className="fl-puces">
            <li className="fl-puce"><i className="fl-pastille" aria-hidden="true" />{t('ouverture.enLigne')}</li>
          </ul>
        </div>
        <p className="fl-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
      <div className="fl-s1-plat" aria-hidden="true">
        <Carte vue="log" reps={10} tab="muscle" />
      </div>
    </section>
  );
}
