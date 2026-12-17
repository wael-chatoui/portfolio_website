import { getTranslations } from 'next-intl/server';
import Plateau from '../plateau';

type Legende = { k: string; t: string };
type Vignette = { label: string; k: string };

const BASE = { a1: 1, a2: 0.45, a3: 0.45, q: 0, vo: 0, mic: 0, lv: 0, ans: 0, s1: 0, s2: 0, s3: 0, row: 0, act: 0, e1: 0, e2: 0, e3: 0, f1: 0, f2: 0 };
const VIG = { a1: 1, a2: 1, a3: 1, q: 1, vo: 1, mic: 0, lv: 0, ans: 0, s1: 0, s2: 0, s3: 0, row: 0, act: 0, e1: 0, e2: 0, e3: 0, f1: 0, f2: 0 };
// Frozen state of the stage for each of the five storyboard vignettes (flat mode).
const ETATS = [
  { vars: { ...VIG, vo: 0, mic: 0.6 }, solo: 1 },
  { vars: { ...VIG, mic: 1, lv: 0.5 }, solo: 1 },
  { vars: { ...VIG, lv: 0.85, ans: 1 }, solo: 1 },
  { vars: { ...VIG, s1: 1, s2: 1, s3: 1, f1: 1 }, solo: 2 },
  { vars: { ...VIG, s1: 1, s2: 1, s3: 1, row: 1, act: 1, e1: 1, e2: 1, e3: 1, f1: 1, f2: 1 }, solo: 3 },
] as const;

/**
 * Scene 3: the tool at work. Pinned: the live stage, legends and ruler follow the scroll (main.ts). Flat (no pin): a five-step
 * storyboard with one frozen stage per vignette, and a text transcript for assistive technology.
 */
export default async function Outil() {
  const t = await getTranslations('projet-miria');
  const legendes = t.raw('outil.legendes') as Legende[];
  const vignettes = t.raw('outil.vignettes') as Vignette[];
  const lignes = t.raw('outil.transcript.lignes') as string[];
  return (
    <section id="outil" className="pj-piste mi-s3" data-scene data-theme="sombre" aria-labelledby="mi-h3" aria-describedby="mi-desc3">
      <p className="sr-only" id="mi-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <div className="mi-live" id="mi-live" aria-hidden="true">
          <div className="mi-cadre" id="mi-cadre"><Plateau vars={BASE} /></div>
        </div>
        <div className="mi-s3-bas">
          <h2 className="mi-h3" id="mi-h3">
            <span className="etiquette mi-k">{t('outil.etiquette')}</span>
            <span className="etiquette mi-ill3"><i className="mi-led" />{t('outil.illustration')}</span>
          </h2>
          <div className="mi-legs" id="mi-legs">
            {legendes.map((l, i) => (
              <article key={i} className="mi-leg" data-i={i}>
                <p className="etiquette mi-leg-k">{l.k}</p><h3 className="mi-leg-t">{l.t}</h3>
              </article>
            ))}
          </div>
        </div>
        <div className="mi-s3-dr">
          <p className="mi-num mi-num3 t-chiffre" aria-hidden="true">{t('outil.numero')}</p>
          <div className="mi-regle" id="mi-regle" aria-hidden="true">
            <i className="mi-regle-c" />
            {Array.from({ length: 6 }, (_, i) => <span key={i} className="mi-regle-n" />)}
            {[1, 2, 3, 4, 5].map((n) => <span key={n} className="mi-regle-l">{n}</span>)}
          </div>
        </div>
      </div>
      <ol className="mi-story">
        {legendes.map((l, i) => (
          <li key={i} className="mi-vig">
            <div className="mi-vig-st" role="group" aria-label={vignettes[i].label}><Plateau {...ETATS[i]} /></div>
            <div className="mi-vig-t"><p className="etiquette mi-vig-k">{vignettes[i].k}</p><h3 className="mi-leg-t">{l.t}</h3></div>
          </li>
        ))}
      </ol>
      <div className="mi-transcript">
        <h3>{t('outil.transcript.titre')}</h3>
        <ol>{lignes.map((l, i) => <li key={i}>{l}</li>)}</ol>
      </div>
    </section>
  );
}
