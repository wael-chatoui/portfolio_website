import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

/** Scene 1: title and lede over the garage, the site screen on a stand. */
export default async function Ouverture() {
  const t = await getTranslations('projet-nikolife');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="pj-piste nk-s1" data-scene data-theme="sombre" aria-labelledby="nk-h1">
      <div className="pj-calque">
        <div className="nk-s1-txt">
          <p className="etiquette nk-k">{t('ouverture.kicker')}</p>
          <h1 className="nk-titre" id="nk-h1"><span className="nk-t-a">{titre[0]}</span> <span className="nk-t-b">{titre[1]}</span></h1>
          <p className="nk-lede">{t('ouverture.lede')}</p>
          <ul className="nk-puces">
            <li className="nk-puce"><i className="nk-led" aria-hidden="true" />{t('ouverture.enLigne')}</li>
          </ul>
        </div>
        {/* suppressHydrationWarning: transition.js sets view-transition-name on [data-ecran] before hydration */}
        <div className="nk-ecran" id="nk-ecran" data-ecran suppressHydrationWarning>
          <span className="nk-e-cad">
            <Image src="/parcours/projects/nikolife.jpg" width={1440} height={900} alt={t('ouverture.capture')} sizes="(max-width: 700px) 90vw, 560px" loading="eager" decoding="async" />
          </span>
          <i className="nk-e-led" aria-hidden="true" />
        </div>
        <p className="nk-ill">{t('ouverture.illustration')}</p>
        <p className="nk-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
    </section>
  );
}
