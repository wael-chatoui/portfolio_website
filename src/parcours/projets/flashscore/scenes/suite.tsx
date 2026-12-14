import { getTranslations } from 'next-intl/server';
import FinProjet from '../../commun/fin-projet';
import { Tuile } from './commun';

/** Scene 5: call to action, link to the code, full-time marker, and the band to the next project (Screen AI Copilot). */
export default async function Suite() {
  const t = await getTranslations('projet-flashscore');
  return (
    <FinProjet
      prefixe="fs"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: 'https://github.com/wael-chatoui/flashscore-scraper', label: t('suite.voir') }}
      suivant={{ slug: 'screen-ai-copilot', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
    >
      <div className="fs-fin" aria-hidden="true">
        <p className="fs-fin-m"><span className="etiquette">{t('suite.finMatch')}</span><b>90<i>’</i></b></p>
        <div className="fs-fin-t">{[...t('suite.fin')].map((c, i) => <Tuile key={i} c={c} i={i} />)}</div>
      </div>
    </FinProjet>
  );
}
