import { getTranslations } from 'next-intl/server';
import Telephone from '../telephone';

/** Scene 2: the need. Notifications pile up on the phone; the list below is the text equivalent for screen readers. */
export default async function Besoin() {
  const t = await getTranslations('projet-notifai');
  const notifs = t.raw('besoin.notifications') as string[];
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
      <ul className="sr-only nf-s2-notifs">{notifs.map((n) => <li key={n}>{n}</li>)}</ul>
    </section>
  );
}
