/**
 * Inline script run in <head> before first paint (see src/app/(parcours)/layout.tsx).
 * Replaces the per-page inline scripts of the prototype:
 *   - html.js                         always
 *   - html[data-page]                 "projet" under /projets/<slug>, "liste" elsewhere (read by transition.js and transition.css)
 *   - html[data-projet]               the slug, under /projets/<slug>
 *   - html.pj-pin                     presentations: scenes pin (not with prefers-reduced-motion nor ?flat)
 *   - html.sc-pin, html.sc-intro      home only (path "/"): same conditions
 * It mutates <html>, hence suppressHydrationWarning on <html>.
 */
export const headScript = `(function(){var r=document.documentElement,c=r.classList,m=/^\\/projets\\/([^/]+)/.exec(location.pathname);c.add('js');r.setAttribute('data-page',m?'projet':'liste');if(m)r.setAttribute('data-projet',m[1]);if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!/[?&]flat/.test(location.search)){if(m)c.add('pj-pin');else if(location.pathname==='/')c.add('sc-pin','sc-intro')}})()`;
