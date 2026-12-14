import { getTranslations } from 'next-intl/server';
import Telephone from '../telephone';

/** Scene 2: the need. Notifications pile up on the phone (decorative, hidden from assistive tech). */
export default async function Besoin() {
  const t = await getTranslations('projet-notifai');
  return (
    <section id="besoin" className="pj-piste nf-s2" data-scene data-theme="sombre" aria-labelledby="nf-h2">
      <div className="pj-calque">
        <div className="nf-s2-txt">
          <p className="etiquette nf-k">{t('besoin.kicker')}</p>
          <h2 className="nf-titre2" id="nf-h2">{t('besoin.titre')}</h2>
          <p className="nf-lede">{t('besoin.lede')}</p>
        </div>
      </div>
      <div className="nf-s2-plat" aria-hidden="true">
        <div className="nf-vig-tel"><Telephone lk={1} ch={0} ag={0} bd={0} nd={1} messages={0} /></div>
      </div>
    </section>
  );
}
