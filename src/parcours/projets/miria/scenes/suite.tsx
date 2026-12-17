import { getTranslations } from 'next-intl/server';
import FinProjet from '../../commun/fin-projet';
import Rayon from '../rayon';

/** Scene 5: call to action, link to miria.ai, and the band to the next project (Lead Generation CRM). */
export default async function Suite() {
  const t = await getTranslations('projet-miria');
  return (
    <FinProjet
      prefixe="mi"
      titre={t.raw('suite.titre') as string[]}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: 'https://miria.ai', label: t('suite.voir') }}
      fine={t('suite.fine')}
      suivant={{ slug: 'leads', nom: t('suite.suivant.nom') }}
      decor={<Rayon />}
    />
  );
}
