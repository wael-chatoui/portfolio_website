import { getTranslations } from 'next-intl/server';
import FinProjet, { Anneau } from '../../commun/fin-projet';

/** Scene 5: call to action (internal tool: no link to a product), text ring, and the band to the next project (Attio Bridge). */
export default async function Suite() {
  const t = await getTranslations('projet-leads');
  return (
    <FinProjet
      prefixe="lg"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      suivant={{ slug: 'attio', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
    >
      <Anneau
        prefixe="lg"
        id="lg-anneau"
        texte={t('suite.anneau')}
        icone={
          <svg viewBox="0 0 20 20" focusable="false">
            <path d="M10 2.5c-3.2 0-5.8 2.5-5.8 5.7 0 4.3 5.8 9.3 5.8 9.3s5.8-5 5.8-9.3c0-3.2-2.6-5.7-5.8-5.7z" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="10" cy="8.2" r="2" fill="currentColor" />
          </svg>
        }
      />
    </FinProjet>
  );
}
