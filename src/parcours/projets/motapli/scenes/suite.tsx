import { getLocale, getTranslations } from 'next-intl/server';
import { campaignUrl } from '@/lib/site';
import FinProjet from '../../commun/fin-projet';
import Logo from '../logo';

/** Scene 5: what comes next (the demo), the call to action (the product first, a call second), and the band to Fluide. */
export default async function Suite() {
  const t = await getTranslations('projet-motapli');
  const en = (await getLocale()) === 'en';
  return (
    <FinProjet
      prefixe="mp"
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: campaignUrl('https://motapli.com', 'motapli', en ? '/' : '/fr'), label: t('suite.voir') }}
      fine={t('suite.fine')}
      produitEnPremier
      suivant={{ slug: 'fluide', nom: t('suite.suivant.nom') }}
      rond={<Logo className="mp-anneau-logo" />}
    />
  );
}
