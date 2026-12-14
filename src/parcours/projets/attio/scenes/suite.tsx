import { getTranslations } from 'next-intl/server';
import FinProjet, { Anneau } from '../../commun/fin-projet';
import Cable from './cable';

const FIL = 'M-20 150 C 220 210, 360 90, 600 140 S 900 170, 1010 112';

/** Scene 5: call to action (internal tool, no link to a product), text ring, and the band to the next project (Niko' Life Rent). */
export default async function Suite() {
  const t = await getTranslations('projet-attio');
  return (
    <FinProjet
      prefixe="ab"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      suivant={{ slug: 'nikolife', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
      decor={<svg className="ab-s5-fil" aria-hidden="true" focusable="false" viewBox="0 0 1000 200" preserveAspectRatio="none"><Cable d={FIL} /></svg>}
    >
      <Anneau
        prefixe="ab"
        id="ab-anneau"
        texte={t('suite.anneau')}
        icone={
          <svg viewBox="0 0 24 24" focusable="false">
            <rect x="3" y="6" width="18" height="12" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 18v2.4M17 18v2.4M8 6V3.6h8V6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M7.4 10v4M10.2 10v4M13.8 10v4M16.6 10v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        }
      />
    </FinProjet>
  );
}
