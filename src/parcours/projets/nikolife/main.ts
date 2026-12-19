import type { Etat, Parcours } from '@/parcours/types';

/* NIKO’ LIFE RENT: what moves in the drawn garage (scenes 1 to 3, pinned mode only; flat mode is CSS alone).
   Everything follows the scroll: no timer, no loop. Y = scroll inside .nk-monde, in screen heights.
   Scene 1  the green car drives off to the right.
   Scene 2  a grey car crosses the garage, the three lines light up.
   Scene 3  the lamp comes down, the fleet drives past with its prices, the green 308 stops, its card opens, then the message.
   Cars are placed from the centre of the screen: --x in pixels, --roue the angle of their wheels. */

export type Vehicule = { nom: string; prix: string };

/** The car that stops, last of the fleet. */
const CHOISIE = 5;
/** Where each caption of scene 3 starts, as a share of its pinned scroll. */
const PAS = [0, 0.3, 0.5, 0.7];

export function demarrer(P: Parcours, flotte: Vehicule[]) {
  const PJ = window.PROJET;
  const id = (n: string) => document.getElementById(n) as HTMLElement;
  const monde = id('nk-monde');
  if (!PJ?.pinned || !monde) return undefined;
  const { put, seg, sm } = PJ;
  const fixe = id('nk-fixe'), s2 = id('besoin'), s3 = id('outil');
  const depart = id('nk-auto-1'), passage = id('nk-auto-2'), file = [...fixe.querySelectorAll<HTMLElement>('.nk-flotte')];
  const lampe = id('nk-lampe'), etiquette = id('nk-etiq'), mention = id('nk-mention'), fiche = id('nk-fiche'), bulle = id('nk-bulle');
  const [nom, prix] = [...etiquette.children];
  const titre = id('nk-h2'), lignes = [...s2.querySelectorAll('.nk-ln')], legendes = [...s3.querySelectorAll<HTMLElement>('.nk-legs > .nk-leg')];
  let W = 0, H = 0, large = 0, largeFile = 0, y2 = 0, y3 = 0, course = 1, nommee = -1;

  /** x: distance from the centre of the screen. The wheels turn by that distance (radius: 84/1200 of the car). */
  function conduire(auto: HTMLElement, x: number, l: number) {
    const visible = Math.abs(x) < (W + l) / 2;
    put(auto, 'visibility', visible ? 'visible' : 'hidden');
    if (!visible) return;
    put(auto, '--x', `${x.toFixed(1)}px`);
    put(auto, '--roue', `${((x / l) * 818.5).toFixed(1)}deg`);
  }

  function frame({ vh }: Etat) {
    const r = monde.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    if (fixe.clientWidth !== W || fixe.clientHeight !== H) {
      W = fixe.clientWidth; H = fixe.clientHeight;
      large = passage.offsetWidth; largeFile = file[0].offsetWidth;
      y2 = s2.offsetTop / H; y3 = s3.offsetTop / H; course = s3.offsetHeight / H - 1;
    }
    const Y = -r.top / H;

    const sortie = seg(0.1, y2 - 0.3, Y);
    conduire(depart, (sortie * sortie * (W + large)) / 2, large);

    conduire(passage, (seg(y2 - 0.6, y2 + 1.3, Y) - 0.5) * (W + large), large);
    put(titre, 'opacity', sm(y2 - 0.36, y2 - 0.16, Y).toFixed(3));   // shown once it is above the car
    lignes.forEach((l, i) => l.classList.toggle('nk-allume', Y > y2 - 0.12 + i * 0.32));

    const p = (Y - y3) / course;
    put(lampe, '--lampe', sm(-0.3, -0.14, p).toFixed(3));
    lampe.classList.toggle('nk-allume', p > -0.15);
    const rang = 6.7 * (1 - Math.pow(1 - seg(-0.3, PAS[1], p), 2)) - 1.7;
    const depart3 = sm(PAS[1] - 0.05, PAS[1] + 0.05, p) * W;       // the others drive on when the green one stops
    file.forEach((auto, k) => conduire(auto, (rang - k) * 1.14 * largeFile + (k === CHOISIE ? 0 : depart3), largeFile));
    const proche = P.clamp(Math.round(rang), 0, CHOISIE);
    if (proche !== nommee) { nommee = proche; nom.textContent = flotte[proche].nom; prix.textContent = flotte[proche].prix; }

    put(etiquette, '--o', (sm(-0.1, -0.04, p) * (1 - sm(PAS[1], PAS[1] + 0.03, p))).toFixed(3));
    put(mention, '--o', sm(-0.1, -0.04, p).toFixed(3));
    legendes.forEach((l, i) => {
      const entre = i ? sm(PAS[i], PAS[i] + 0.025, p) : sm(-0.13, -0.05, p), sort = i < 3 ? sm(PAS[i + 1] - 0.025, PAS[i + 1], p) : 0;
      put(l, '--o', (entre * (1 - sort)).toFixed(3));
      put(l, '--dy', `${((1 - entre) * 14 - sort * 12).toFixed(1)}px`);
    });
    put(fiche, '--o', (sm(PAS[1] + 0.01, PAS[1] + 0.06, p) * (1 - sm(PAS[3] - 0.04, PAS[3], p))).toFixed(3));
    put(fiche, '--prix', sm(PAS[2], PAS[2] + 0.05, p).toFixed(3));
    put(bulle, '--o', sm(PAS[3], PAS[3] + 0.05, p).toFixed(3));
  }
  return P.on(frame);
}
