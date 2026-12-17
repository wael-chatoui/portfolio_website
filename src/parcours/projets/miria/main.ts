import type { Etat, Parcours } from '@/parcours/types';

/* MIRIA.AI : ce que montrent les écrans des scènes 2 et 3, selon le défilement
   --------------------------------------------------------------------------
   La mise en page est entièrement en CSS (miria.css). Sans html.pj-pin, ce module ne fait rien : la page garde
   l'état rendu par le serveur. Lancé après l'hydratation par useDemarrage, il renvoie une fonction d'arrêt.
   Scène 2   les trois blocs, séparés, se rejoignent dans une même fenêtre.
   Scène 3   on écrit à l'experte, on lui parle, elle répond, ses documents s'allument, l'abonnement devient actif.
             Écran large : les trois panneaux côte à côte, allumés l'un après l'autre. Étroit : un seul à la fois (--cam).
   Tout se calcule depuis la position de la page : ni minuterie, ni boucle. */

/** Scene 3, share of the pinned scroll (0 to 1): when each thing starts and ends. */
const TEMPS = {
  micro: [0.15, 0.2], voix: [0.225, 0.285], ans: [0.35, 0.365], reponse: [0.37, 0.53], duree: [0.225, 0.56],
  docs: [0.555, 0.605], s1: [0.6, 0.63], s2: [0.645, 0.675], s3: [0.69, 0.72],
  abo: [0.745, 0.795], row: [0.79, 0.83], act: [0.85, 0.89], e1: [0.84, 0.865], e2: [0.875, 0.9], e3: [0.91, 0.935],
} as const;
/** Start of each legend, same scale. */
const LEGENDES = [0, 0.17, 0.34, 0.555, 0.745, 2];
const DUREE = 31; // length of the fictional call, in seconds

export function demarrer(P: Parcours): (() => void) | undefined {
  const PJ = window.PROJET, doc = document;
  const monde = doc.getElementById('mi-monde');
  if (!PJ?.pinned || !monde) return undefined;
  const { sm, seg } = PJ;
  const un = <T extends HTMLElement>(sel: string, dans: ParentNode = doc) => dans.querySelector(sel) as T;
  const tous = (sel: string, dans: ParentNode = doc) => [...dans.querySelectorAll<HTMLElement>(sel)];
  const put = (el: HTMLElement, k: string, v: number) => PJ.put(el, k, v.toFixed(3));

  const s2 = un('#besoin'), s3 = un('#outil'), s4 = un('#livre'), s5 = un('#suite'), calque = un('.pj-calque', s3);
  const ilots = un('#mi-ilots'), cue = un('.mi-cue'), liste = tous('#mi-liste > li'), mur = un('#mi-mur');
  const st = un('#mi-live > .mi-st'), duree = un('time', st), legendes = tous('.mi-legs > .mi-leg', s3);
  const barres = tous('.mi-bars i', st).map((el) => ({ el, b: parseFloat(el.style.getPropertyValue('--b')) }));
  const texte = (k: string) => { const el = un(`[data-k="${k}"]`, st); return { t: un('.t', el), entier: un('.g', el).textContent ?? '' }; };
  const question = texte('q'), reponse = texte('a');

  /** Writes a text up to `p` (0 to 1). */
  function ecrire({ t, entier }: ReturnType<typeof texte>, p: number) {
    const s = entier.slice(0, Math.round(entier.length * p));
    if (t.textContent !== s) t.textContent = s;
  }

  function outil(p: number, arrivee: number) {
    const v = (k: keyof typeof TEMPS) => sm(TEMPS[k][0], TEMPS[k][1], p);
    const docs = v('docs'), abo = v('abo');
    put(st, '--o2', docs); put(st, '--o3', abo); put(st, '--cam', docs + abo);
    put(st, '--vo', v('voix')); put(st, '--mic', v('micro'));
    for (const k of ['ans', 's1', 's2', 's3', 'row', 'act', 'e1', 'e2', 'e3'] as const) put(st, `--${k}`, v(k));

    /* la question s'écrit pendant que la scène arrive : les écrans ne sont jamais vides */
    put(st, '--q', sm(0.3, 0.35, arrivee)); ecrire(question, seg(0.33, 0.72, arrivee)); ecrire(reponse, seg(TEMPS.reponse[0], TEMPS.reponse[1], p));

    /* le niveau de la voix : la question, puis la réponse */
    const parle = sm(0.268, 0.285, p) * (1 - sm(0.335, 0.345, p)) * 0.6 + sm(0.345, 0.36, p) * (1 - sm(0.535, 0.55, p)) * 0.95;
    put(st, '--lv', parle * (0.62 + 0.38 * Math.abs(Math.sin(p * 260))));
    barres.forEach(({ el, b }, i) => put(el, '--b', b * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.8 + p * 190)))));
    const h = `00:${String(Math.round(seg(TEMPS.duree[0], TEMPS.duree[1], p) * DUREE)).padStart(2, '0')}`;
    if (duree.textContent !== h) duree.textContent = h;

    legendes.forEach((l, k) => {
      const entre = k ? sm(LEGENDES[k], LEGENDES[k] + 0.018, p) : 1, sort = sm(LEGENDES[k + 1] - 0.02, LEGENDES[k + 1] - 0.002, p);
      put(l, '--lo', entre * (1 - sort));
      PJ!.put(l, '--ly', `${(entre < 1 ? (1 - entre) * 14 : sort * -12).toFixed(1)}px`);
    });
  }

  function image(s: Etat) {
    const r = monde!.getBoundingClientRect(), H = calque.offsetHeight, y = -r.top;
    if (r.bottom > -20) {
      const y2 = s2.offsetTop, y3 = s3.offsetTop;
      put(cue, '--cue', 1 - sm(0, 0.3, y / y2));
      const ensemble = seg(y2 - H * 0.2, y3 - H * 1.05, y);
      put(ilots, '--j', sm(0.2, 0.75, ensemble)); put(ilots, '--j2', sm(0.68, 0.92, ensemble));
      if (y > y3 - H * 1.1) outil(seg(y3, y3 + s3.offsetHeight - H, y), seg(y3 - H, y3 + H * 0.3, y));
    }

    /* scène 4 : les lignes de la liste arrivent l'une après l'autre. Scène 5 : la rangée de livres monte */
    const h4 = s4.getBoundingClientRect().top, h5 = s5.getBoundingClientRect().top;
    if (h4 < s.vh) liste.forEach((l, i) => put(l, '--in', sm(0.3 + i * 0.1, 0.5 + i * 0.1, 1 - h4 / s.vh)));
    if (h5 < s.vh) put(mur, '--rise', 0.15 + 0.85 * sm(0.05, 0.8, 1 - h5 / s.vh));
  }

  return P.on(image);
}
