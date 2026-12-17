import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import SiteAnalytics from '@/components/site-analytics';
import { isProduction } from '@/lib/site';
import { fontVariables } from '@/parcours/fonts';
import { headScript } from '@/parcours/head-script';
import { racine } from '@/parcours/metadata';
import '@/parcours/styles/style.css';
import '@/parcours/styles/transition.css';
import '@/parcours/styles/langue.css';

export const metadata: Metadata = racine;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#07080a',
};

export default async function ParcoursLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const t = await getTranslations('parcours');

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript }} />
        {/* Blocking on purpose: pageswap / pagereveal must not be missed (cross-document view transitions). */}
        <script src="/parcours/transition.js" />
      </head>
      <body>
        <a className="skip" href="#contenu">{t('skip')}</a>
        {children}
        <Suspense fallback={null}><SiteAnalytics enabled={isProduction} /></Suspense>
      </body>
    </html>
  );
}
