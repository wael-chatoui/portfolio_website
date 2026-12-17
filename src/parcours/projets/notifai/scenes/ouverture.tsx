import { getTranslations } from 'next-intl/server';
import Telephone from '../telephone';

/** Scene 1: title and lede over the room, the static phone lies below (flat mode). */
export default async function Ouverture() {
  const t = await getTranslations('projet-notifai');
  return (
    <section id="ouverture" className="pj-piste nf-s1" data-scene data-theme="sombre" aria-labelledby="nf-h1">
      <div className="pj-calque">
        <div className="nf-s1-txt">
          <p className="etiquette nf-k">{t('ouverture.kicker')}</p>
          <h1 className="nf-titre" id="nf-h1">{t('ouverture.titre')}</h1>
          <p className="nf-lede">{t('ouverture.lede')}</p>
          <ul className="nf-puces">
            <li className="nf-puce"><i className="nf-led" aria-hidden="true" />{t('ouverture.enLigne')}</li>
            <li className="nf-ill">{t('ouverture.illustration')}</li>
          </ul>
        </div>
        <p className="nf-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
      <div className="nf-s1-plat" aria-hidden="true">
        <div className="nf-vig-tel"><Telephone lk={1} ch={0} ag={0} bd={1} nd={0} messages={0} /></div>
      </div>
    </section>
  );
}
