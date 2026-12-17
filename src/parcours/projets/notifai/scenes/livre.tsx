import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

const IMG = '/parcours/projects/notifai/';

/** Scene 4: what was delivered, with three screens of the public site. */
export default async function Livre() {
  const t = await getTranslations('projet-notifai');
  return (
    <section id="livre" className="nf-s4 m-grain" data-scene data-theme="papier" aria-labelledby="nf-h4">
      <div className="nf-s4-in">
        <div>
          <h2 className="nf-t4" id="nf-h4">{t('livre.titre')}</h2>
          <ul className="nf-liste" id="nf-liste">
            {(t.raw('livre.liste') as string[]).map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>
        <figure className="nf-ecrans">
          <Image className="nf-cap nf-cap1" src={`${IMG}accueil-bureau.jpg`} width={1440} height={900} alt={t('livre.captures.accueil')} sizes="(max-width: 899px) 92vw, 46vw" loading="lazy" decoding="async" />
          <Image className="nf-cap nf-cap2" src={`${IMG}produit-bureau.jpg`} width={1440} height={900} alt={t('livre.captures.produit')} sizes="(max-width: 899px) 64vw, 32vw" loading="lazy" decoding="async" />
          <Image className="nf-cap nf-cap3" src={`${IMG}fonctionnement-mobile.jpg`} width={780} height={1688} alt={t('livre.captures.mobile')} sizes="(max-width: 899px) 26vw, 13vw" loading="lazy" decoding="async" />
          <figcaption className="pj-mention">{t('livre.legende')}</figcaption>
        </figure>
      </div>
    </section>
  );
}
