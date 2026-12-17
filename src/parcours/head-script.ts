/**
 * Inline script run in <head> before first paint (see src/app/(parcours)/layout.tsx).
 * Replaces the per-page inline scripts of the prototype:
 *   - html.js                         always
 *   - html[data-page]                 "projet" under /projets/<slug>, "liste" elsewhere (read by transition.js and transition.css)
 *   - html[data-projet]               the slug, under /projets/<slug>
 *   - html.pj-pin                     presentations: scenes pin (not with prefers-reduced-motion nor ?flat)
 *   - html.sc-pin                     home only (path "/"): same conditions
 *   Windows shorter than 480 px (200% zoom, phone held sideways) get the static layout too: a pinned scene would cut its text.
 *   The effect modules read these classes (projet.ts: pj-pin; ouverture.ts: sc-pin is added by the module itself, see report).
 * Home only, for the arrival (src/parcours/accueil/arrivee.tsx):
 *   - html.arr-tard                   the page opens further down (back from a presentation, reload, anchor): the posters stay hidden
 *                                     until effets/arrivee.ts has drawn the right one
 *   - html.arr-porte                  phones, first visit: "even better on a computer" covers the page (?porte shows it again anywhere).
 *                                     Closing it works from here, before the bundle: the choice is kept in localStorage, html.arr-entre fades
 *                                     it out, the "arr:entre" event tells the modules
 *   - html.arr-ouvre                  the name makes its entrance, at the top of the page or when the phone screen closes
 * It mutates <html>, hence suppressHydrationWarning on <html>.
 */
function enTete() {
  const racine = document.documentElement;
  const classes = racine.classList;
  const projet = /^\/projets\/([^/]+)/.exec(location.pathname);
  classes.add('js');
  racine.setAttribute('data-page', projet ? 'projet' : 'liste');
  if (projet) racine.setAttribute('data-projet', projet[1]);
  const epingle = !matchMedia('(prefers-reduced-motion: reduce)').matches && innerHeight >= 480 && !/[?&]flat/.test(location.search);
  if (epingle && projet) classes.add('pj-pin');
  if (location.pathname !== '/') return;
  if (epingle) classes.add('sc-pin');

  const tard = !!location.hash || (history.state && history.state.py > 30);
  let porte = /[?&]porte/.test(location.search);
  try {
    porte = porte || (!tard && matchMedia('(max-width: 599px) and (pointer: coarse)').matches && !localStorage.getItem('parcours.ordinateur'));
  } catch { /* storage blocked: the choice could not be kept, so the screen would come back every time */ }
  classes.add(porte ? 'arr-porte' : tard ? 'arr-tard' : 'arr-ouvre');
  if (!porte) return;
  document.addEventListener('click', function ferme(e) {
    if (!(e.target as Element).closest('#porte-go')) return;
    document.removeEventListener('click', ferme);
    try { localStorage.setItem('parcours.ordinateur', '1'); } catch { /* see above */ }
    classes.remove('arr-porte');
    classes.add('arr-entre', 'arr-ouvre');
    document.dispatchEvent(new Event('arr:entre'));
    setTimeout(() => classes.remove('arr-entre'), 450);
  });
}
export const headScript = `(${enTete.toString()})()`;
