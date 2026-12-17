import { getRequestConfig } from 'next-intl/server';
import { getUserLocale } from './locale';

// One file per namespace for the parcours pages: messages/<locale>/<namespace>.json.
// The legacy messages/<locale>.json keeps serving the old pages (outils).
export const namespaces = [
  'parcours',
  'accueil',
  'projet-notifai',
  'projet-phoenix',
  'projet-miria',
  'projet-leads',
  'projet-attio',
  'projet-nikolife',
  'projet-screen-ai-copilot',
  'projet-flashscore',
  'projet-motapli',
  'projet-fluide',
] as const;

export default getRequestConfig(async () => {
  const locale = await getUserLocale();
  const legacy = (await import(`../../messages/${locale}.json`)).default;
  const parts = await Promise.all(
    namespaces.map(async (ns) => [ns, (await import(`../../messages/${locale}/${ns}.json`)).default] as const),
  );

  return {
    locale,
    messages: { ...legacy, ...Object.fromEntries(parts) },
  };
});
