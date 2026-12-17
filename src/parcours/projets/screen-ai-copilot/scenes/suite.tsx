import { getTranslations } from 'next-intl/server';
import FinProjet from '../../commun/fin-projet';

/** Scene 5: call to action, link to the public repository, and the band to the next project (Notifai). */
export default async function Suite() {
  const t = await getTranslations('projet-screen-ai-copilot');
  return (
    <FinProjet
      prefixe="bb"
      titre={t.raw('suite.titre') as string[]}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: 'https://github.com/wael-chatoui/AI-CALL-Blackbox', label: t('suite.voir') }}
      suivant={{ slug: 'notifai', nom: t('suite.suivant.nom') }}
      rond={
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      }
    />
  );
}
