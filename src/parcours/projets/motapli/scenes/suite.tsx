import { getTranslations } from 'next-intl/server';
import { campaignUrl } from '@/lib/site';
import { getLocale } from 'next-intl/server';
import FinProjet, { Anneau } from '../../commun/fin-projet';
import Logo, { Coche } from '../logo';

/** Scene 5: what comes next (the demo), the call to action (the product first, a call second), and the band to Fluide. */
export default async function Suite() {
  const t = await getTranslations('projet-motapli');
  const en = (await getLocale()) === 'en';
  return (
    <FinProjet
      prefixe="mp"
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: campaignUrl('https://motapli.com', 'motapli', en ? '/' : '/fr'), label: t('suite.voir') }}
      produitEnPremier
      fine={t('suite.fine')}
      suivant={{ slug: 'fluide', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
      decor={<><div className="mp-table5" aria-hidden="true"><i className="mp-feuille5" /><i className="mp-anneaux5" /><i className="mp-jour5" /><i className="mp-crayon5" /><i className="mp-gomme5" /><i className="mp-clip5" /></div><p className="mp-fond" aria-hidden="true"><span>{t('suite.fond')}</span><Coche className="mp-fond-coche" /></p></>}
    >
      <Anneau prefixe="mp" texte={t('suite.anneau')} icone={<Logo className="mp-anneau-logo" />} />
    </FinProjet>
  );
}
