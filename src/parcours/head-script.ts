/**
 * Inline script run in <head> before first paint (see src/app/(parcours)/layout.tsx).
 * Replaces the per-page inline scripts of the prototype:
 *   - html.js                         always
 *   - html[data-page]                 "projet" under /projets/<slug>, "liste" elsewhere (read by transition.js and transition.css)
 *   - html[data-projet]               the slug, under /projets/<slug>
 *   - html.pj-pin                     presentations: scenes pin (not with prefers-reduced-motion nor ?flat)
 *   - html.sc-pin, html.sc-intro      home only (path "/"): same conditions
 *   Windows shorter than 480 px (200% zoom, phone held sideways) get the static layout too: a pinned scene would cut its text.
 *   The effect modules read these classes (projet.ts: pj-pin; ouverture.ts: sc-pin is added by the module itself, see report).
 * It mutates <html>, hence suppressHydrationWarning on <html>.
 */
export const headScript = `(function(){var r=document.documentElement,c=r.classList,m=/^\\/projets\\/([^/]+)/.exec(location.pathname);c.add('js');r.setAttribute('data-page',m?'projet':'liste');if(m)r.setAttribute('data-projet',m[1]);if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&innerHeight>=480&&!/[?&]flat/.test(location.search)){if(m)c.add('pj-pin');else if(location.pathname==='/')c.add('sc-pin','sc-intro')}})()`;
