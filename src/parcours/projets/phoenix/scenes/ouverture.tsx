import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

export default async function Ouverture() {
  const t = await getTranslations('projet-phoenix');
  return (
    <section id="ouverture" className="pj-piste ph-s1" data-scene data-theme="sombre" aria-labelledby="ph-h1">
      <div className="pj-calque">
        <div className="ph-s1-haut">
          <p className="etiquette ph-k">{t('ouverture.k')}</p>
          <p className="ph-lede">{t('ouverture.lede')}</p>
          <ul className="ph-puces">
            <li className="ph-puce">
              <i className="ph-led" aria-hidden="true" />
              {t('ouverture.puce')}
            </li>
          </ul>
          <p className="ph-ill etiquette">{t('ouverture.ill')}</p>
        </div>
        <h1 className="ph-titre" id="ph-h1">
          <span className="ph-mot">
            <span>{t('ouverture.mot')}</span>
          </span>
          {' '}
          <span className="ph-mot">
            <span>{t('ouverture.mot_2')}</span>
          </span>
        </h1>
        <figure className="ph-carte" id="ph-ecran" data-ecran suppressHydrationWarning>
          <Image src="/parcours/projects/phoenix/hero-accueil.jpg" width={960} height={600} alt={t('ouverture.carte_alt')} loading="eager" sizes="(max-width: 700px) 90vw, 960px" />
          <i className="pj-coin c1" aria-hidden="true" />
          <i className="pj-coin c2" aria-hidden="true" />
          <i className="pj-coin c3" aria-hidden="true" />
          <i className="pj-coin c4" aria-hidden="true" />
        </figure>
        <p className="ph-cue" aria-hidden="true">
          <span>{t('ouverture.cue')}</span>
          <i />
        </p>
      </div>
    </section>
  );
}
