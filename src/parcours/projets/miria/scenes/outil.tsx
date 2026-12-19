import type { ComponentProps } from 'react';
import { getTranslations } from 'next-intl/server';
import Plateau from '../plateau';

// Frozen screen of each legend (flat mode).
const ETATS: readonly ComponentProps<typeof Plateau>[] = [
  { seul: 1, etat: { vo: 0, mic: 0 } },
  { seul: 1, etat: { vo: 1, lv: 0.5, ans: 0, s1: 0, s2: 0, s3: 0 } },
  { seul: 1, etat: { vo: 1, lv: 0.85, s1: 0, s2: 0, s3: 0 } },
  { seul: 2 },
  { seul: 3 },
];

/**
 * Scene 3: the tool at work. Pinned: the three screens and the legends follow the scroll (main.ts).
 * Flat (no pin): one frozen screen per legend. The transcript is for assistive technology.
 */
export default async function Outil() {
  const t = await getTranslations('projet-miria');
  const legendes = t.raw('outil.legendes') as string[];
  const vignettes = t.raw('outil.vignettes') as string[];
  const lignes = t.raw('outil.transcript.lignes') as string[];
  return (
    <section id="outil" className="pj-piste mi-s3" data-scene data-theme="sombre" aria-labelledby="mi-h3" aria-describedby="mi-desc3">
      <div className="pj-calque">
        <h2 className="mi-h3" id="mi-h3">{t('outil.titre')}</h2>
        <p className="sr-only" id="mi-desc3">{t('outil.description')}</p>
        <div className="mi-live" id="mi-live" aria-hidden="true"><Plateau etat={{ vo: 0 }} /></div>
        <div className="mi-bas">
          <div className="mi-legs">{legendes.map((l) => <h3 key={l} className="mi-leg">{l}</h3>)}</div>
          <p className="pj-mention">{t('outil.illustration')}</p>
        </div>
      </div>
      <ol className="mi-story">
        {legendes.map((l, i) => (
          <li key={l}><div role="group" aria-label={vignettes[i]}><Plateau {...ETATS[i]} /></div><h3 className="mi-leg">{l}</h3></li>
        ))}
      </ol>
      <div className="mi-transcript">
        <h3>{t('outil.transcript.titre')}</h3>
        <ol>{lignes.map((l) => <li key={l}>{l}</li>)}</ol>
      </div>
    </section>
  );
}
