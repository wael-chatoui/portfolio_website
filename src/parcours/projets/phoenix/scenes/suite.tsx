import { getTranslations } from 'next-intl/server';
import FinProjet, { Anneau } from '../../commun/fin-projet';

const SOLEIL = (
  <svg className="ph-s5-soleil" viewBox="-500 -500 1000 1000" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth="1.3">
      <circle r="130" />
      <circle r="190" />
      <circle r="260" />
      <circle r="340" />
      <circle r="430" />
    </g>
    <g stroke="currentColor" strokeWidth="1.3">
      <path d="M130 0L500 0" />
      <path d="M126 34L319 85" />
      <path d="M113 65L433 250" />
      <path d="M92 92L233 233" />
      <path d="M65 113L250 433" />
      <path d="M34 126L85 319" />
      <path d="M0 130L0 500" />
      <path d="M-34 126L-85 319" />
      <path d="M-65 113L-250 433" />
      <path d="M-92 92L-233 233" />
      <path d="M-113 65L-433 250" />
      <path d="M-126 34L-319 85" />
      <path d="M-130 0L-500 0" />
      <path d="M-126 -34L-319 -85" />
      <path d="M-113 -65L-433 -250" />
      <path d="M-92 -92L-233 -233" />
      <path d="M-65 -113L-250 -433" />
      <path d="M-34 -126L-85 -319" />
      <path d="M0 -130L0 -500" />
      <path d="M34 -126L85 -319" />
      <path d="M65 -113L250 -433" />
      <path d="M92 -92L233 -233" />
      <path d="M113 -65L433 -250" />
      <path d="M126 -34L319 -85" />
    </g>
  </svg>
);

/** Scene 5: call to action, link to the live site, text ring, and the band to the next project (Miria). */
export default async function Suite() {
  const t = await getTranslations('projet-phoenix');
  return (
    <FinProjet
      prefixe="ph"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      bouton="btn btn-ink"
      voir={{ url: 'https://becomephoenix.com', label: t('suite.voir') }}
      fine={t('suite.fine')}
      suivant={{ slug: 'miria', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
      decor={SOLEIL}
    >
      <Anneau
        prefixe="ph"
        texte={t('suite.anneau')}
        icone={
          <svg viewBox="0 0 20 20" focusable="false">
            <rect x="2.5" y="4" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M2.5 8.2h15M6.5 2.5v3M13.5 2.5v3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="12.6" cy="12.6" r="1.7" fill="currentColor" />
          </svg>
        }
      />
    </FinProjet>
  );
}
