import { getTranslations } from 'next-intl/server';
import FinProjet from '../../commun/fin-projet';
import { MUR } from '../donnees';
import Rayon from '../rayon';

/** Scene 5: call to action, link to miria.ai, and the band to the next project (Lead Generation CRM). */
export default async function Suite() {
  const t = await getTranslations('projet-miria');
  return (
    <FinProjet
      prefixe="mi"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      bouton="btn btn-ink"
      voir={{ url: 'https://miria.ai', label: t('suite.voir') }}
      fine={t('suite.fine')}
      fineClasse="mi-fine5"
      suivant={{ slug: 'leads', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
      decor={<Rayon id="mi-mur" className="mi-mur" dos={MUR} />}
    />
  );
}
