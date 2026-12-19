import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { isProduction, siteUrl } from '@/lib/site';

type Entree = {
  titre: string;
  description: string;
  /** Path of the page, e.g. '/' or '/projets/notifai'. */
  chemin: string;
  /** Picture shown when the link is shared: public/parcours/partage/<image>.jpg, 1200 x 630. In French only: the robots that build these previews have no language cookie. */
  image: string;
};

/**
 * Metadata of one parcours page: title, description, canonical, Open Graph and Twitter.
 * Use it from generateMetadata with strings read from messages (never hardcoded):
 *   export async function generateMetadata() { const t = await getTranslations('accueil'); return metadonnees({ titre: t('meta.titre'), description: t('meta.description'), chemin: '/', image: 'accueil' }); }
 * metadataBase, authors and robots (index only in production) come from the layout.
 */
export async function metadonnees({ titre, description, chemin, image }: Entree): Promise<Metadata> {
  const locale = await getLocale();
  const url = `/parcours/partage/${image}.jpg`;
  return {
    title: titre,
    description,
    alternates: { canonical: chemin },
    openGraph: {
      type: 'website',
      siteName: 'Wael Chatoui',
      title: titre,
      description,
      url: chemin,
      locale: locale === 'fr' ? 'fr_FR' : 'en_US',
      images: [{ url, width: 1200, height: 630, alt: titre }],
    },
    twitter: { card: 'summary_large_image', title: titre, description, images: [url] },
  };
}

export const racine: Metadata = {
  metadataBase: new URL(siteUrl),
  authors: [{ name: 'Wael Chatoui', url: siteUrl }],
  robots: { index: isProduction, follow: isProduction },
};
