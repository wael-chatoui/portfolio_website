import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

const IMG = '/parcours/projects/miria/';

/** Scene 4: Wael's share of the work, with two screens of the public site. */
export default async function Livre() {
  const t = await getTranslations('projet-miria');
  return (
    <section id="livre" className="mi-s4" data-scene data-theme="papier" aria-labelledby="mi-h4">
      <div className="mi-s4-in">
        <div>
          <h2 className="mi-t4" id="mi-h4">{t('livre.titre')}</h2>
          <p className="mi-s4-note">{t('livre.note')}</p>
          <ul className="mi-liste" id="mi-liste">{(t.raw('livre.liste') as string[]).map((l) => <li key={l}>{l}</li>)}</ul>
        </div>
        <figure className="mi-ecrans">
          <p className="mi-fine">{t('livre.fine')}</p>
          <Image className="mi-cap mi-cap1" src={`${IMG}cerveau-bureau.jpg`} width={1440} height={900} alt={t('livre.captures.cerveau')} sizes="(max-width: 899px) 92vw, 46vw" loading="lazy" decoding="async" />
          <Image className="mi-cap mi-cap2" src={`${IMG}accueil-mobile.jpg`} width={780} height={1688} alt={t('livre.captures.mobile')} sizes="(max-width: 899px) 26vw, 13vw" loading="lazy" decoding="async" />
          <figcaption className="pj-mention">{t('livre.legende')}</figcaption>
        </figure>
      </div>
    </section>
  );
}
