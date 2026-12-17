import { getTranslations } from 'next-intl/server';

/** Scene 1: title and lede over the map, the diagram "map to tracking" (the opening screen of the transition). */
export default async function Ouverture() {
  const t = await getTranslations('projet-leads');
  const legende = t.raw('ouverture.legende') as string[];
  return (
    <section id="ouverture" className="pj-piste lg-s1" data-scene data-theme="sombre" aria-labelledby="lg-h1">
      <div className="pj-calque">
        <div className="lg-s1-txt">
          <p className="etiquette lg-k">{t('ouverture.kicker')}</p>
          <h1 className="lg-titre" id="lg-h1"><span className="lg-t1">{t('ouverture.titre1')}</span> <span className="lg-t2">{t('ouverture.titre2')}</span></h1>
          <p className="lg-lede">{t('ouverture.lede')}</p>
          <ul className="lg-puces">
            <li className="lg-puce"><i className="lg-led" aria-hidden="true" />{t('ouverture.interne')}</li>
            <li className="lg-ill">{t('ouverture.illustration')}</li>
          </ul>
        </div>
        <figure className="lg-feuille-w">
          {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
          <div className="lg-ecran" id="lg-ecran" data-ecran suppressHydrationWarning>
            <svg viewBox="0 0 150 94" role="img" aria-label={t('ouverture.schema')} focusable="false"><rect className="tf" x="6" y="12" width="138" height="62" /><rect className="an" x="3" y="9" width="6" height="6" /><rect className="an" x="141" y="9" width="6" height="6" /><rect className="an" x="3" y="71" width="6" height="6" /><rect className="an" x="141" y="71" width="6" height="6" /><path className="cote" d="M6 84h138M6 81v6M144 81v6M6 84h52M92 84h52" /><rect className="bx" x="12" y="22" width="36" height="42" /><rect className="bx" x="57" y="22" width="36" height="42" /><rect className="bx" x="102" y="22" width="36" height="42" /><path d="M48 43h9M95 43h9M54 40l3 3-3 3M101 40l3 3-3 3" /><path d="M30 30c-4 0-7 3-7 7 0 5 7 11 7 11s7-6 7-11c0-4-3-7-7-7z" /><circle cx="30" cy="37" r="2" /><path d="M65 32h10l3 4h8v18H65zM65 40h22" /><path d="M110 33l4 4 7-8M110 46l4 4 7-8M125 33h8M125 46h8" /></svg>
            <i className="pj-coin c1" aria-hidden="true" /><i className="pj-coin c2" aria-hidden="true" /><i className="pj-coin c3" aria-hidden="true" /><i className="pj-coin c4" aria-hidden="true" />
          </div>
          <figcaption className="etiquette lg-feuille-l">{t('ouverture.plan')}</figcaption>
        </figure>
        <ul className="lg-hud etiquette" aria-label={t('ouverture.legendeLabel')}>
          {legende.map((l, i) => <li key={i} className={i === 0 ? 'is-on' : undefined}><i />{l}</li>)}
        </ul>
        <p className="lg-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
    </section>
  );
}
