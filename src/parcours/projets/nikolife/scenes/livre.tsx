import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

/** Scene 4: what the customer got, with the fleet on a computer and the prices on a phone. */
export default async function Livre() {
  const t = await getTranslations('projet-nikolife');
  const liste = t.raw('livre.liste') as string[];
  return (
    <section id="livre" className="nk-s4 m-grain" data-scene data-theme="papier" aria-labelledby="nk-h4">
      <div className="nk-s4-in">
        <div>
          <h2 className="nk-t4" id="nk-h4">{t('livre.titre')}</h2>
          <ul className="nk-liste">{liste.map((l) => <li key={l}>{l}</li>)}</ul>
        </div>
        <div className="nk-ecrans">
          <Image className="nk-bur" src="/parcours/projects/nikolife/flotte-bureau.jpg" width={1440} height={900} alt={t('livre.captures.bureau')} sizes="(max-width: 899px) 92vw, 52vw" loading="lazy" decoding="async" />
          <Image className="nk-mob" src="/parcours/projects/nikolife/tarifs-mobile.jpg" width={780} height={1688} alt={t('livre.captures.mobile')} sizes="(max-width: 899px) 40vw, 220px" loading="lazy" decoding="async" />
        </div>
      </div>
    </section>
  );
}
