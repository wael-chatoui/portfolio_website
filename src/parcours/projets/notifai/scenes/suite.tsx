import { getTranslations } from 'next-intl/server';
import FinProjet, { Anneau } from '../../commun/fin-projet';

/** Scene 5: call to action, link to the live product, text ring, and the band to the next project (Phoenix Oasis). */
export default async function Suite() {
  const t = await getTranslations('projet-notifai');
  return (
    <FinProjet
      prefixe="nf"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: 'https://notifai.fr', label: t('suite.voir') }}
      fine={t('suite.fine')}
      suivant={{ slug: 'phoenix', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
    >
      <Anneau
        prefixe="nf"
        id="nf-anneau"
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
