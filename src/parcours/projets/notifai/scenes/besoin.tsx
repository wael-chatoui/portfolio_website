import { getTranslations } from 'next-intl/server';
import Telephone from '../telephone';

/** Scene 2: the need. Messages pile up on the phone during the day (on the shared phone when pinned, on this one otherwise). */
export default async function Besoin() {
  const t = await getTranslations('projet-notifai');
  return (
    <section id="besoin" className="pj-piste nf-s2" data-scene data-theme="sombre" aria-labelledby="nf-h2">
      <div className="pj-calque">
        <div className="nf-s2-txt">
          <h2 className="nf-titre2" id="nf-h2">{t('besoin.titre')}</h2>
          <p className="nf-lede">{t('besoin.lede')}</p>
        </div>
      </div>
      <div className="nf-s2-plat" aria-hidden="true"><Telephone ecran="verrou" alerte="liste" /></div>
    </section>
  );
}
