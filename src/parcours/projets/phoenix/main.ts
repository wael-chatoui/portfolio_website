import type { Etat, Parcours } from '@/parcours/types';

/* PHOENIX OASIS: what moves in scenes 1 to 3 (pinned mode only; flat mode is CSS alone). Everything follows the scroll: no timer, no loop.
   Camera   the pavilion grows and moves aside for the need, then the valley goes down under the window (--a, --b; geometry in phoenix.css).
   Scene 3  the window of the site goes through a pre-booking, then the dashboard of the team takes its place.
   p = share of the pinned scroll of scene 3, 0 to 1. Y = scroll inside .ph-monde, in screen heights. */

/** Where each caption of scene 3 starts. */
const PAS = [0, 0.18, 0.34, 0.6, 0.8];
/** Clicks of the visitor: retreat, occupancy, language menu, its three languages, confirmation. */
const CLIC = { sejour: 0.1, occupation: 0.26, menu: 0.39, langues: [0.44, 0.49, 0.54], envoi: 0.7 };

export function demarrer(P: Parcours) {
  const PJ = window.PROJET;
  const id = (n: string) => document.getElementById(n) as HTMLElement;
  const monde = id('ph-monde');
  if (!PJ?.pinned || !monde) return undefined;
  const { put, sm } = PJ;
  const vallee = id('ph-vallee'), s2 = id('besoin'), s3 = id('outil'), nav = id('ph-nav'), ui = id('ph-ui'), dash = id('ph-dash'), curseur = id('ph-curseur');
  const recue = dash.querySelector<HTMLElement>('.ph-d-new')!, legendes = [...s3.querySelectorAll<HTMLElement>('.ph-leg')];
  const ici = document.documentElement.lang, langues = [...['fr', 'en', 'es'].filter((l) => l !== ici), ici];   // the language of the page comes back last
  let L = 0, H = 0, y2 = 0, y3 = 0, course = 1, trajet: { p: number; x: number; y: number }[] = [];

  /** Cursor: waits on each target a little before and after its click. */
  function mesurer(vh: number) {
    L = ui.clientWidth; H = vh;
    y2 = s2.offsetTop / H; y3 = s3.offsetTop / H; course = s3.offsetHeight / H - 1;
    const cadre = ui.getBoundingClientRect();
    const cible = (sel: string) => { const r = nav.querySelector(sel)!.getBoundingClientRect(); return { x: r.left - cadre.left + r.width * 0.6, y: r.top - cadre.top + r.height * 0.55 }; };
    const dehors = { x: L * 0.62, y: ui.clientHeight * 1.05 }, etape = (p: number, sel: string) => [{ p: p - 0.02, ...cible(sel) }, { p: p + 0.025, ...cible(sel) }];
    trajet = [{ p: 0, ...dehors }, ...etape(CLIC.sejour, '.ph-u-cartes [data-i="1"]'), ...etape(CLIC.occupation, '.ph-u-occs [data-i="0"]'), ...etape(CLIC.menu, '.ph-u-lang'),
      ...CLIC.langues.flatMap((p, i) => etape(p, `.ph-u-pop [data-l="${langues[i]}"]`)), ...etape(CLIC.envoi, '.ph-u-envoi .ph-u-bouton'), { p: PAS[4], ...dehors }];
  }
  const attribut = (nom: string, v: string) => { if (nav.dataset[nom] !== v) nav.dataset[nom] = v; };

  function outil(p: number) {
    const choisies = CLIC.langues.filter((x) => p >= x).length;
    attribut('vue', p < PAS[1] ? '1' : p < PAS[3] ? '2' : p < CLIC.envoi + 0.015 ? '4' : 'ok');
    attribut('sel', p < CLIC.sejour ? '' : '1');
    attribut('occ', p < CLIC.occupation ? '' : '0');
    attribut('pop', p >= CLIC.menu && p < CLIC.langues[2] + 0.015 ? '1' : '0');
    attribut('lang', choisies ? langues[choisies - 1] : ici);

    const i = trajet.findIndex((e) => e.p > p), b = trajet[i < 0 ? trajet.length - 1 : Math.max(i, 1)], a = trajet[trajet.indexOf(b) - 1], k = sm(a.p, b.p, p);
    const clic = [CLIC.sejour, CLIC.occupation, CLIC.menu, ...CLIC.langues, CLIC.envoi].some((x) => Math.abs(p - x) < 0.007);
    put(curseur, '--cx', `${P.lerp(a.x, b.x, k).toFixed(1)}px`);
    put(curseur, '--cy', `${P.lerp(a.y, b.y, k).toFixed(1)}px`);
    put(curseur, '--clic', clic ? '.82' : '1');
    put(curseur, '--o', (sm(0.02, 0.05, p) * (1 - sm(0.74, 0.77, p))).toFixed(3));

    put(dash, '--vu', sm(PAS[4] - 0.03, PAS[4] + 0.03, p).toFixed(3));
    put(recue, '--recue', sm(PAS[4] + 0.04, PAS[4] + 0.08, p).toFixed(3));

    legendes.forEach((l, n) => {
      const entre = n ? sm(PAS[n], PAS[n] + 0.025, p) : 1, sort = n < 4 ? sm(PAS[n + 1] - 0.025, PAS[n + 1], p) : 0;
      put(l, '--o', (entre * (1 - sort)).toFixed(3));
      put(l, '--dy', `${((1 - entre) * 14 - sort * 12).toFixed(1)}px`);
    });
  }

  return P.on(({ vh }: Etat) => {
    const r = monde.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    if (ui.clientWidth !== L || vh !== H) mesurer(vh);
    const Y = -r.top / H;
    put(vallee, '--a', sm(0.3, y2 - 0.05, Y).toFixed(4));
    put(vallee, '--b', sm(y3 - 1.05, y3 - 0.5, Y).toFixed(4));
    outil(P.clamp((Y - y3) / course));
  });
}
