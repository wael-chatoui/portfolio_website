import { getTranslations } from 'next-intl/server';
import FinProjet, { Anneau } from '../../commun/fin-projet';

/** Scene 5: call to action, link to the public repository, text ring, and the band to the next project (Notifai). */
export default async function Suite() {
  const t = await getTranslations('projet-screen-ai-copilot');
  return (
    <FinProjet
      prefixe="bb"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: 'https://github.com/wael-chatoui/AI-CALL-Blackbox', label: t('suite.voir') }}
      fine={t('suite.fine')}
      suivant={{ slug: 'notifai', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
    >
      <Anneau
        prefixe="bb"
        id="bb-anneau"
        texte={t('suite.anneau')}
        icone={
          <svg viewBox="0 0 24 24" focusable="false">
            <path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        }
      />
    </FinProjet>
  );
}
