import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

/** Scene 4: what was delivered. The wireframe fills with the real screenshots as the section enters (main.ts). */
export default async function Livre() {
  const t = await getTranslations('projet-notifai');
  const liste = t.raw('livre.liste') as string[];
  const tags = t.raw('livre.tags') as string[];
  return (
    <section id="livre" className="nf-s4 m-grain" data-scene data-theme="papier" aria-labelledby="nf-h4">
      <div className="nf-coupe" id="nf-coupe" aria-hidden="true">
        <i className="nf-coupe-b" /><span className="etiquette">{t('livre.coupe.nom')}</span><span className="etiquette">{t('livre.coupe.reperes')}</span>
      </div>
      <i className="nf-quad" aria-hidden="true" />
      <div className="nf-s4-in">
        <div className="nf-s4-txt">
          <p className="etiquette nf-k4">{t('livre.kicker')}</p>
          <h2 className="nf-t4" id="nf-h4">{t('livre.titre')}</h2>
          <ol className="nf-liste" id="nf-liste">
            {liste.map((l, i) => (
              <li key={l}><span className="nf-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="nf-lt">{l}</span></li>
            ))}
          </ol>
          <ul className="nf-tags" aria-label={t('livre.technologies')}>{tags.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
        <figure className="nf-ecrans" id="nf-ecrans">
          <div className="nf-bur" id="nf-bur">
            <svg className="nf-epure" viewBox="0 0 520 325" preserveAspectRatio="none" aria-hidden="true">
              <g fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
                <rect x="1" y="1" width="518" height="323" />
                <rect x="120" y="14" width="280" height="26" rx="13" pathLength="1" />
                <rect x="190" y="84" width="140" height="10" pathLength="1" />
                <rect x="150" y="104" width="220" height="10" pathLength="1" />
                <rect x="215" y="130" width="90" height="20" rx="10" pathLength="1" />
                <rect x="40" y="190" width="130" height="110" rx="12" pathLength="1" />
                <rect x="195" y="190" width="130" height="110" rx="12" pathLength="1" />
                <rect x="350" y="190" width="130" height="110" rx="12" pathLength="1" />
              </g>
            </svg>
            <Image className="nf-cap" src="/parcours/projects/notifai/accueil-bureau.jpg" width={1440} height={900} alt={t('livre.captures.accueil')} sizes="(max-width: 700px) 100vw, 760px" loading="lazy" decoding="async" />
            <i className="nf-balai" aria-hidden="true" />
          </div>
          <div className="nf-bur2" id="nf-bur2" aria-hidden="true">
            <Image className="nf-cap" src="/parcours/projects/notifai/produit-bureau.jpg" width={1440} height={900} alt="" sizes="(max-width: 700px) 90vw, 540px" loading="lazy" decoding="async" />
          </div>
          <div className="nf-mob" id="nf-mob">
            <Image className="nf-cap" src="/parcours/projects/notifai/fonctionnement-mobile.jpg" width={780} height={1688} alt={t('livre.captures.mobile')} sizes="(max-width: 700px) 30vw, 170px" loading="lazy" decoding="async" />
          </div>
          <i className="pj-coin c1" aria-hidden="true" /><i className="pj-coin c2" aria-hidden="true" /><i className="pj-coin c3" aria-hidden="true" /><i className="pj-coin c4" aria-hidden="true" />
          <figcaption className="etiquette nf-legende">{t('livre.legende')}</figcaption>
        </figure>
      </div>
    </section>
  );
}
