import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

/** Scene 4: what was delivered, with the site screenshots in the morning car park. */
export default async function Livre() {
  const t = await getTranslations('projet-nikolife');
  const liste = t.raw('livre.liste') as string[];
  return (
    <section id="livre" className="nk-s4 m-grain" data-scene data-theme="papier" aria-labelledby="nk-h4">
      <div className="nk-bandeau" id="nk-bandeau" aria-hidden="true"><i className="nk-bandeau-b" /><span className="etiquette">{t('livre.coupe.nom')}</span></div>
      <i className="nk-places" aria-hidden="true" />
      <div className="nk-s4-in">
        <div className="nk-s4-txt">
          <p className="etiquette nk-k4">{t('livre.kicker')}</p>
          <h2 className="nk-t4" id="nk-h4">{t('livre.titre')}</h2>
          <ol className="nk-liste" id="nk-liste">
            {liste.map((l, i) => (
              <li key={i}><span className="nk-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="nk-lt">{l}</span></li>
            ))}
          </ol>
        </div>
        <figure className="nk-ecrans" id="nk-ecrans">
          <div className="nk-bur2" id="nk-bur2" aria-hidden="true">
            <Image className="nk-cap" src="/parcours/projects/nikolife/tarifs-bureau.jpg" width={1440} height={900} alt="" sizes="(max-width: 700px) 90vw, 640px" loading="lazy" decoding="async" />
          </div>
          <div className="nk-bur" id="nk-bur">
            <Image className="nk-cap" src="/parcours/projects/nikolife/flotte-bureau.jpg" width={1440} height={900} alt={t('livre.captures.bureau')} sizes="(max-width: 700px) 90vw, 640px" loading="lazy" decoding="async" />
            <i className="nk-barriere" aria-hidden="true" />
          </div>
          <div className="nk-mob" id="nk-mob">
            <Image className="nk-cap" src="/parcours/projects/nikolife/tarifs-mobile.jpg" width={780} height={1688} alt={t('livre.captures.mobile')} sizes="(max-width: 700px) 40vw, 240px" loading="lazy" decoding="async" />
          </div>
          <i className="pj-coin c1" aria-hidden="true" /><i className="pj-coin c2" aria-hidden="true" /><i className="pj-coin c3" aria-hidden="true" /><i className="pj-coin c4" aria-hidden="true" />
        </figure>
      </div>
    </section>
  );
}
