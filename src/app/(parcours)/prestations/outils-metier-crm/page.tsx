import type { Viewport } from 'next';
import { getTranslations } from 'next-intl/server';
import { calendlyUrl, siteUrl } from '@/lib/site';
import EcranOutil from '@/parcours/accueil/ecrans';
import { CONTACT } from '@/parcours/accueil/donnees';
import { BarrePage } from '@/parcours/composants/barre';
import Parcours from '@/parcours/demarrage';
import { metadonnees } from '@/parcours/metadata';
import '@/parcours/prestations/crm.css';

// Service page « Outils métier et CRM »: the first need of the home (its pink, its screen), for people who arrive from a search engine.
const chemin = '/prestations/outils-metier-crm';

export const viewport: Viewport = { themeColor: '#ff80b2' };

export async function generateMetadata() {
  const t = await getTranslations('prestation-crm');
  return metadonnees({ titre: t('meta.titre'), description: t('meta.description'), chemin, image: 'outils-metier-crm' });
}

export default async function OutilsMetier() {
  const t = await getTranslations('prestation-crm');
  const p = await getTranslations('parcours');
  const questions = t.raw('questions.lignes') as { question: string; reponse: string }[];
  const onglet = <span className="sr-only"> {p('nouvelOnglet')}</span>;
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: t('meta.service'),
    description: t('meta.description'),
    url: `${siteUrl}${chemin}`,
    provider: { '@type': 'Person', name: p('marque'), url: siteUrl },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(service).replace(/</g, '\\u003c') }} />
      <BarrePage />
      <main id="contenu">
        <section className="crm-tete" data-theme="papier" data-besoin="1" aria-labelledby="crm-t">
          <div className="crm-in">
            <div className="crm-mots">
              <h1 className="crm-t" id="crm-t">{t('ouverture.titre')}</h1>
              <p className="crm-p">{t('ouverture.texte')}</p>
              <Reserver onglet={onglet} label={t('suite.reserver')} mention={p('appel')} />
            </div>
            {/* project-leads + data-ecran: the slide transition grows this screen into the one of the presentation */}
            <div className="crm-exemple" id="project-leads">
              <div className="crm-ecran" data-ecran suppressHydrationWarning><EcranOutil cle="01" premier /></div>
              <p className="crm-legende">
                {t('ouverture.exemple')} <a href="/projets/leads" data-vers="droite" data-projet="leads">{t('ouverture.voir')}</a>
              </p>
            </div>
          </div>
        </section>

        <div className="m-grille" data-theme="papier">
          {(['besoin', 'livraison'] as const).map((s) => (
            <section className="crm-partie" key={s} aria-labelledby={`crm-${s}`}>
              <h2 className="crm-h" id={`crm-${s}`}>{t(`${s}.titre`)}</h2>
              <ul className="crm-lignes">
                {(t.raw(`${s}.lignes`) as string[]).map((l) => <li key={l}>{l}</li>)}
              </ul>
            </section>
          ))}
          <section className="crm-partie" aria-labelledby="crm-questions">
            <h2 className="crm-h" id="crm-questions">{t('questions.titre')}</h2>
            <dl className="crm-lignes">
              {questions.map((q) => (
                <div key={q.question}>
                  <dt>{q.question}</dt>
                  <dd>{q.reponse}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <section className="crm-fin m-orange" data-theme="orange" aria-labelledby="crm-suite">
          <div className="crm-in">
            <h2 className="crm-t" id="crm-suite">{t('suite.titre')}</h2>
            <div className="crm-mots">
              <p className="crm-p">{t('suite.texte')}</p>
              <div className="crm-btns">
                <Reserver onglet={onglet} label={t('suite.reserver')} />
                <a className="btn btn-ligne" href={`mailto:${CONTACT.mail}`}>{t('suite.ecrire')}</a>
              </div>
              <p><a className="lien" href="/" data-vers="gauche">{t('suite.accueil')}</a></p>
            </div>
          </div>
        </section>
      </main>
      <Parcours besoins={[1, 2, 3, 4].map((n) => p(`besoins.${n}` as never))} />
    </>
  );
}

function Reserver({ label, onglet, mention }: { label: string; onglet: React.ReactNode; mention?: string }) {
  return (
    <div className="crm-appel">
      <a className="btn btn-ink" href={calendlyUrl} target="_blank" rel="noopener noreferrer">{label}{onglet}</a>
      {mention && <p className="etiquette">{mention}</p>}
    </div>
  );
}
