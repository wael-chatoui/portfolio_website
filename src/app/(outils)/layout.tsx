import type { Metadata } from "next";
import { Suspense } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import { syne, dmSans } from "@/app/font";
import { isProduction } from '@/lib/site';
import SiteAnalytics from '@/components/site-analytics';
import { namespaces } from '@/i18n/request';
import "./globals.css";

// Only the private studio is left under this layout: nothing here is meant for search engines or link previews.
export const metadata: Metadata = { title: 'Studio | Wael Chatoui', robots: { index: false, follow: false } };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  // The parcours namespaces belong to the other root layout: do not ship them to the studio.
  const messages = Object.fromEntries(Object.entries(await getMessages()).filter(([key]) => !(namespaces as readonly string[]).includes(key)));
  const t = await getTranslations('nav');

  return (
    <html lang={locale} className="dark">
      <body
        className={`${syne.variable} ${dmSans.variable} font-body grain`}
      >
        <noscript><style>{'[style*="opacity:0"] { opacity: 1 !important; transform: none !important; }'}</style></noscript>
        <NextIntlClientProvider messages={messages}>
            <a href="#main-content" className="skip-link">{t('skip')}</a>
            {children}
        </NextIntlClientProvider>
        <Suspense fallback={null}><SiteAnalytics enabled={isProduction}/></Suspense>
      </body>
    </html>
  );
}
