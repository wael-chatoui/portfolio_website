import { getTranslations } from 'next-intl/server';
import { campaignUrl } from '@/lib/site';
import FinProjet, { Anneau } from '../../commun/fin-projet';
import { Bureau } from '../decor';

/** Scene 5: what comes next, then the call to action (open the product), booking as the secondary action, and the band to Motapli. */
export default async function Suite() {
  const t = await getTranslations('projet-fluide');
  return (
    <FinProjet
      prefixe="fl"
      decor={<Bureau rapports={(t.raw('livre.prix.lignes') as { n: string; p: string }[]).slice(0, 2)} illustration={t('suite.illustration')} />}
      kicker={t('suite.kicker')}
      titre={t.raw('suite.titre') as string[]}
      description={t('suite.description')}
      reserver={t('suite.reserver')}
      nouvelOnglet={t('suite.nouvelOnglet')}
      voir={{ url: campaignUrl('https://fluide-ppl.vercel.app', 'fluide', '/welcome#exemple'), label: t('suite.voir') }}
      fine={t('suite.fine')}
      produitEnPremier
      bouton="btn btn-ink"
      suivant={{ slug: 'motapli', nom: t('suite.suivant.nom'), label: t('suite.suivant.label') }}
    >
      <Anneau
        prefixe="fl"
        texte={t('suite.anneau')}
        icone={
          <svg viewBox="0 0 20 20" focusable="false">
            <path d="M4 14.5c3.2 0 3.2-9 6.4-9s3.2 9 5.6 9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <circle cx="10.4" cy="5.5" r="1.7" fill="currentColor" />
          </svg>
        }
      />
    </FinProjet>
  );
}
