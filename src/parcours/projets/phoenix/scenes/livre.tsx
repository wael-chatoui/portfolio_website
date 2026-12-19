import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { entier } from './entier';

const LANGUES = ['fr', 'en', 'es'];

/** Scene 4: the same home page in three languages, then what the centre got, with the pre-booking page and the home page on a phone. */
export default async function Livre() {
  const t = await getTranslations('projet-phoenix');
  const langues = t.raw('livre.langues') as string[], accueils = t.raw('livre.accueils') as string[], liste = t.raw('livre.liste') as string[];
  return (
    <section id="livre" className="ph-s4 m-grain" data-scene data-theme="papier" aria-labelledby="ph-h4">
      <div className="ph-s4-in">
        <h2 className="ph-t4" id="ph-h4">{entier(t('livre.titre'))}</h2>
        <ul className="ph-langues">
          {LANGUES.map((langue, i) => (
            <li key={langue}>
              <Image src={`/parcours/projects/phoenix/accueil-${langue}.jpg`} width={1200} height={750} alt={accueils[i]} sizes="(max-width: 699px) 92vw, 31vw" loading="lazy" decoding="async" />
              <p lang={langue}>{langues[i]}</p>
            </li>
          ))}
        </ul>
        <div className="ph-s4-bas">
          <ul className="ph-liste">{liste.map((l) => <li key={l}>{l}</li>)}</ul>
          <div className="ph-captures">
            <Image className="ph-bur" src="/parcours/projects/phoenix/reservation.jpg" width={1500} height={938} alt={t('livre.reservation')} sizes="(max-width: 899px) 70vw, 46vw" loading="lazy" decoding="async" />
            <Image className="ph-mob" src="/parcours/projects/phoenix/accueil-mobile.jpg" width={780} height={1688} alt={t('livre.mobile')} sizes="(max-width: 699px) 45vw, 15vw" loading="lazy" decoding="async" />
            {/* phones only, in place of the computer page: readable there */}
            <Image className="ph-mob ph-tel" src="/parcours/projects/phoenix/reservation-mobile.jpg" width={780} height={1688} alt={t('livre.reservationMobile')} sizes="45vw" loading="lazy" decoding="async" />
          </div>
        </div>
      </div>
    </section>
  );
}
