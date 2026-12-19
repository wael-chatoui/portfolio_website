import type { Etat, Parcours } from '@/parcours/types';

/* NOTIFAI : ce que montre le téléphone partagé par les scènes 1 à 3, selon le défilement
   --------------------------------------------------------------------------
   La mise en page est entièrement en CSS (notifai.css). Sans html.pj-pin, ce module ne fait rien : la page garde
   l'état rendu par le serveur. Lancé après l'hydratation par useDemarrage, il renvoie une fonction d'arrêt.
   Scène 1   la conversation entière, telle que rendue par le serveur.
   Scène 2   la conversation descend, l'écran verrouillé apparaît, les messages de la journée s'empilent.
   Entre les deux, l'horloge avance jusqu'au soir et les messages s'effacent.
   Scène 3   un message arrive, la conversation s'écrit, l'agenda s'ouvre, les légendes se suivent.
   Tout se calcule depuis la position de la page : ni minuterie, ni boucle. */

/** Scene 3, share of the pinned scroll (0 to 1): when each thing starts and ends. */
const TEMPS = {
  nouveau: [0.01, 0.05], fil: [0.12, 0.17], c1: [0.16, 0.26], n1: [0.29, 0.41], creneaux: [0.43, 0.45], clic: 0.54, c2: [0.57, 0.6], n2: [0.62, 0.7],
  agenda: [0.76, 0.81], carte: [0.82, 0.85], pose: [0.87, 0.89],
} as const;
/** Start of each legend, same scale. */
const LEGENDES = [0, 0.135, 0.28, 0.505, 0.745, 2];

const minutes = (h: string) => { const [a, b] = h.split(':'); return +a * 60 + +b; };
const horloge = (m: number) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;

export function demarrer(P: Parcours): (() => void) | undefined {
  const PJ = window.PROJET, doc = document;
  const monde = doc.getElementById('nf-monde');
  if (!PJ?.pinned || !monde) return undefined;
  const { sm, seg } = PJ;
  const un = <T extends HTMLElement>(sel: string, dans: ParentNode = doc) => dans.querySelector(sel) as T;
  const put = (el: HTMLElement, k: string, v: number) => PJ.put(el, k, v.toFixed(3));

  const s2 = un('#besoin'), s3 = un('#outil'), s4 = un('#livre'), calque = un('.pj-calque', s2);
  const telW = un('#nf-tel'), tel = un('.nf-tel', telW), ecran = un('.nf-ec', tel), plan = un('#nf-plan'), mention = un('#nf-mention'), cue = un('.nf-cue');
  const s2txt = un('.nf-s2-txt', s2), legs = un('.nf-legs', s3), legendes = [...s3.querySelectorAll<HTMLElement>('.nf-leg')], liste = [...doc.querySelectorAll<HTMLElement>('#nf-liste > li')];
  const heure = un('.l-heure', tel), jour = minutes(heure.dataset.jour!), soir = minutes(heure.dataset.soir!);
  const nouveau = un('.l-ban', tel), notifs = [...tel.querySelectorAll<HTMLElement>('.nt:not(.l-ban)')];
  const fil = un('.c-fil', tel), nora = un('.ms-who', tel), creneaux = un('.c-chips', tel), choisi = un('.chip-ok', tel);
  const corps = un('.a-corps', tel), carte = un('.a-carte', tel), pose = un('.a-ok', tel);
  const messages = Object.fromEntries(['c1', 'n1', 'c2', 'n2'].map((k) => {
    const el = un(`.ms[data-k="${k}"]`, tel);
    return [k, { el, t: un('.t', el), texte: un('.g', el).textContent ?? '' }];
  }));

  /** Writes a message up to `p` (0 to 1) and shows its bubble as soon as it starts. Returns how visible it is. */
  function ecrire(k: 'c1' | 'n1' | 'c2' | 'n2', p: number) {
    const m = messages[k], [a, b] = TEMPS[k], vu = sm(a - 0.012, a + 0.003, p);
    const texte = m.texte.slice(0, Math.round(m.texte.length * seg(a, b, p)));
    if (m.t.textContent !== texte) m.t.textContent = texte;
    put(m.el, '--sh', vu);
    return vu;
  }

  /* Petits écrans : le plan de travail cache le bas du téléphone. On mesure ce qui reste visible et le bas de chaque
     élément, pour faire remonter le fil et l'agenda quand il le faut. Mesuré seulement quand la taille change. */
  let taille = '', visible = 0, bas: number[] = [], basCarte = 0;
  const bord = (el: HTMLElement) => { let y = el.offsetHeight, n: HTMLElement | null = el; while (n && n !== ecran) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; } return y; };
  function mesurer(H: number) {
    const t = `${telW.offsetWidth}x${H}`;
    if (t === taille) return;
    taille = t;
    visible = Math.min(ecran.offsetHeight, plan.offsetTop - telW.offsetTop - ecran.offsetTop) - 12;
    bas = [messages.c1.el, messages.n1.el, creneaux, messages.c2.el, messages.n2.el].map(bord);
    basCarte = bord(carte);
  }

  function image(s: Etat) {
    const r = monde!.getBoundingClientRect(), H = calque.offsetHeight, y = -r.top;
    if (r.bottom > -20) {
      mesurer(H);
      const y2 = s2.offsetTop, y3 = s3.offsetTop;
      const arrivee = y / y2, attente = seg(y2 - H * 0.1, y3 - H * 1.06, y), soiree = seg(y3 - H, y3, y), p = seg(y3, y3 + s3.offsetHeight - H, y);
      const avant = soiree < 0.5;

      /* scène 2 */
      notifs.forEach((n, i) => put(n, '--nd', sm(0.04 + i * 0.22, 0.2 + i * 0.22, attente) * (1 - sm(0.1, 0.5, soiree))));
      const h = horloge(jour + (soir - jour) * sm(0.15, 0.75, soiree));
      if (heure.textContent !== h) heure.textContent = h;
      /* petits écrans : les textes s'effacent avant de remonter sur le téléphone */
      const fin3 = y3 + s3.offsetHeight - H;
      put(s2txt, '--sortie', 1 - sm(0, 0.07, soiree)); put(legs, '--sortie', 1 - sm(0, 0.07, seg(fin3, fin3 + H, y)));
      put(mention, '--ill', sm(0.5, 1, arrivee)); put(cue, '--cue', 1 - sm(0, 0.3, arrivee));

      /* le fil : entier sur l'ouverture, puis réécrit dans la scène 3 (le changement se fait quand il est hors de l'écran) */
      const q = avant ? 1 : p;
      const vus = [ecrire('c1', q), ecrire('n1', q), sm(TEMPS.creneaux[0], TEMPS.creneaux[1], q), ecrire('c2', q), ecrire('n2', q)];
      put(nora, '--sh', vus[1]); put(creneaux, '--sh', vus[2]);
      choisi.classList.toggle('is-choisi', q >= TEMPS.clic);
      put(tel, '--ch', avant ? 1 - sm(0.45, 0.9, arrivee) : sm(TEMPS.fil[0], TEMPS.fil[1], p));
      const dernier = vus.reduce((b, vu, i) => b + (bas[i] - b) * vu, 0);
      PJ!.put(fil, '--dec', `${avant ? 0 : Math.max(0, dernier - visible).toFixed(1)}px`);

      /* scène 3 */
      put(nouveau, '--nd', avant ? 0 : sm(TEMPS.nouveau[0], TEMPS.nouveau[1], p));
      put(tel, '--ag', sm(TEMPS.agenda[0], TEMPS.agenda[1], p));
      put(carte, '--cd', sm(TEMPS.carte[0], TEMPS.carte[1], p)); put(pose, '--ck', sm(TEMPS.pose[0], TEMPS.pose[1], p));
      PJ!.put(corps, '--dec', `${Math.max(0, basCarte - visible).toFixed(1)}px`);
      legendes.forEach((l, k) => {
        const entre = k ? sm(LEGENDES[k], LEGENDES[k] + 0.018, p) : 1, sort = sm(LEGENDES[k + 1] - 0.02, LEGENDES[k + 1] - 0.002, p);
        put(l, '--lo', entre * (1 - sort));
        PJ!.put(l, '--ly', `${(entre < 1 ? (1 - entre) * 14 : sort * -12).toFixed(1)}px`);
      });
    }

    /* scène 4 : les lignes de la liste arrivent l'une après l'autre */
    const haut = s4.getBoundingClientRect().top;
    if (haut < s.vh) liste.forEach((l, i) => put(l, '--in', sm(0.3 + i * 0.1, 0.5 + i * 0.1, 1 - haut / s.vh)));
  }

  return P.on(image);
}
