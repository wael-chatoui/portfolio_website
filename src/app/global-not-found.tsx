// 404 for the whole app. There are two root layouts, so no single layout can wrap a not-found page.
// Same look as the parcours pages: style.css, self-hosted fonts, messages in the visitor's locale.
import type { Metadata, Viewport } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { fontVariables } from '@/parcours/fonts';
import { siteUrl } from '@/lib/site';
import '@/parcours/styles/style.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('parcours');
  return {
    metadataBase: new URL(siteUrl),
    title: `${t('introuvable.titre')} | ${t('marque')}`,
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#07080a' };

export default async function GlobalNotFound() {
  const locale = await getLocale();
  const t = await getTranslations('parcours');
  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <main
          className="m-piece"
          style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 20, padding: 'var(--pad)' }}>
          <h1 className="t-grand">{t('introuvable.titre')}</h1>
          <p className="texte" style={{ margin: 0, color: 'var(--mute)' }}>{t('introuvable.texte')}</p>
          {/* A plain anchor: the layouts differ, so this is a full document load anyway. */}
          <a className="btn" href="/">{t('introuvable.retour')}</a>
        </main>
      </body>
    </html>
  );
}
