import { getTranslations } from 'next-intl/server';
import { calendlyUrl } from '@/lib/site';
import FinProjet from '../../commun/fin-projet';
import { Tuile } from './commun';

/** Scene 5: call to action, link to the code, full-time marker (a link to the same booking page as the main button), and the band to the next project (Screen AI Copilot). */
export default async function Suite() {
  const t = await getTranslations('projet-flashscore');
  return (
    <FinProjet
      prefixe="fs"
      titre={t.raw('suite.titre') as string[]}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: 'https://github.com/wael-chatoui/flashscore-scraper', label: t('suite.voir') }}
      suivant={{ slug: 'screen-ai-copilot', nom: t('suite.suivant.nom') }}
    >
      <a className="fs-fin" href={calendlyUrl} target="_blank" rel="noopener noreferrer" aria-hidden="true" tabIndex={-1}>
        <span className="fs-fin-m"><span className="etiquette">{t('suite.finMatch')}</span><b>90<i>’</i></b></span>
        <span className="fs-fin-t">{[...t('suite.fin')].map((c, i) => <Tuile key={i} c={c} i={i} />)}</span>
      </a>
    </FinProjet>
  );
}
