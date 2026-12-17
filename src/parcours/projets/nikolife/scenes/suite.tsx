import { getTranslations } from 'next-intl/server';
import FinProjet from '../../commun/fin-projet';

/** Scene 5: call to action, link to the live site, and the band to the next project (Flashscore Scraper). The ring is a tyre: its rim turns the other way. */
export default async function Suite() {
  const t = await getTranslations('projet-nikolife');
  return (
    <FinProjet
      prefixe="nk"
      titre={t.raw('suite.titre') as string[]}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: 'https://nikolife-rent.com', label: t('suite.voir') }}
      suivant={{ slug: 'flashscore', nom: t('suite.suivant.nom') }}
      rond={
        <svg className="nk-jante" data-anneau viewBox="0 0 100 100" focusable="false">
          <circle cx="50" cy="50" r="44" fill="#d9dee8" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="#8d96a8" strokeWidth="2" />
          <g fill="#14192a">
            {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M50 50 L44 8 A44 44 0 0 1 56 8Z" transform={`rotate(${a} 50 50)`} />)}
          </g>
          <circle cx="50" cy="50" r="13" fill="#0c1425" />
          <circle cx="50" cy="50" r="5" fill="#39e75f" />
        </svg>
      }
    />
  );
}
