import type { Viewport } from 'next';
import { getTranslations } from 'next-intl/server';
import { Barre } from '@/parcours/composants/barre';
import FinDePage from '@/parcours/composants/fin-de-page';
import { metadonnees } from '@/parcours/metadata';
import { Porte } from '@/parcours/accueil/arrivee';
import Lancement from '@/parcours/accueil/lancement';
import Ouverture from '@/parcours/accueil/ouverture';
import Realisations from '@/parcours/accueil/realisations';
import SavoirFaire from '@/parcours/accueil/savoirfaire';
import Produits from '@/parcours/accueil/produits';
import Deroule, { FinDePapier } from '@/parcours/accueil/deroule';
import Engagements from '@/parcours/accueil/engagements';
import Contact from '@/parcours/accueil/contact';
import { BESOINS, CONTACT, SITES } from '@/parcours/accueil/donnees';
import { siteUrl } from '@/lib/site';

// The page opens on the orange poster of the arrival (the other fields come from the layout).
export const viewport: Viewport = { themeColor: '#ff5b1f' };

export async function generateMetadata() {
  const t = await getTranslations('accueil');
  return metadonnees({ titre: t('meta.titre'), description: t('meta.description'), chemin: '/' });
}

// Home: section components in src/parcours/accueil/, effects started by <Lancement/> after hydration.
export default async function Accueil() {
  const t = await getTranslations('accueil');
  const p = await getTranslations('parcours');
  const textes = {
    ecranVeille: t('ouverture.ecran.veille'),
    ecranSite: t.raw('ouverture.ecran.site') as string,
    ecranOutil: t.raw('ouverture.ecran.outil') as string,
    annonce: t.raw('ouverture.annonce') as string,
    reals: BESOINS.map((b) => t(`realisations.projets.${b.slug}.nom` as never)),
    sites: SITES,
  };
  // Structured data (rendered on the server): the person, in the page language; knowsAbout lists the four needs in plain words.
  const personne = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Wael Chatoui',
    url: siteUrl,
    jobTitle: t('donnees.metier'),
    knowsAbout: BESOINS.map((b) => t(`besoins.${b.cle}.titre` as never)),
    sameAs: [CONTACT.github, CONTACT.linkedin, CONTACT.instagram],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personne).replace(/</g, '\\u003c') }} />
      <Porte />
      <Barre avecLangue={false} theme="affiche" />
      <main id="contenu">
        <Ouverture />
        <SavoirFaire />
        <Realisations />
        <FinDePapier />
        <Produits />
        <Deroule />
        <Engagements />
      </main>
      <Contact />
      <Lancement besoins={[1, 2, 3, 4].map((n) => p(`besoins.${n}`))} textes={textes} />
      <FinDePage id="tr-fin" />
    </>
  );
}
