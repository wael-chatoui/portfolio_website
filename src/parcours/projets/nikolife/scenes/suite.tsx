import { getTranslations } from 'next-intl/server';
import FinProjet from '../../commun/fin-projet';

/** Scene 5: call to action, link to the live site, the wheel-shaped text ring, and the band to the next project (Flashscore Scraper). */
export default async function Suite() {
  const t = await getTranslations('projet-nikolife');
  return (
    <FinProjet
      prefixe="nk"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      bouton="btn btn-ink"
      voir={{ url: 'https://nikolife-rent.com', label: t('suite.voir') }}
      suivant={{ slug: 'flashscore', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
    >
      <div className="nk-rond" aria-hidden="true">
        <svg className="nk-anneau" data-anneau viewBox="0 0 200 200" focusable="false">
          <defs><path id="nk-cercle" d="M100 100m-80 0a80 80 0 1 1 160 0a80 80 0 1 1-160 0" /></defs>
          <circle cx="100" cy="100" r="98" fill="#0c1425" />
          <circle cx="100" cy="100" r="95" fill="none" stroke="#2a3550" strokeWidth="1" />
          <text><textPath href="#nk-cercle" startOffset="0" textLength="498" lengthAdjust="spacing">{t('suite.anneau')}</textPath></text>
        </svg>
        <svg className="nk-jante" data-anneau viewBox="0 0 100 100" focusable="false">
          <circle cx="50" cy="50" r="44" fill="#d9dee8" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="#8d96a8" strokeWidth="2" />
          <g fill="#14192a">
            {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M50 50 L44 8 A44 44 0 0 1 56 8Z" transform={`rotate(${a} 50 50)`} />)}
          </g>
          <circle cx="50" cy="50" r="13" fill="#0c1425" />
          <circle cx="50" cy="50" r="5" fill="#39e75f" />
        </svg>
      </div>
    </FinProjet>
  );
}
