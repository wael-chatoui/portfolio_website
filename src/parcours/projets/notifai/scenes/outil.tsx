import type { ComponentProps } from 'react';
import { getTranslations } from 'next-intl/server';
import Telephone from '../telephone';

type Legende = { t: string; d: string };

// Frozen phone of each legend (flat mode).
const ETATS: readonly ComponentProps<typeof Telephone>[] = [
  { ecran: 'verrou', alerte: 'soir' },
  { ecran: 'fil', messages: 1 },
  { ecran: 'fil', messages: 2 },
  { ecran: 'fil', messages: 4 },
  { ecran: 'agenda' },
];

/**
 * Scene 3: the tool at work. Pinned: the legends follow the scroll (main.ts) while the conversation is written on the shared phone.
 * Flat (no pin): one frozen phone per legend. The transcript is for assistive technology.
 */
export default async function Outil() {
  const t = await getTranslations('projet-notifai');
  const legendes = t.raw('outil.legendes') as Legende[];
  const vignettes = t.raw('outil.vignettes') as string[];
  const lignes = t.raw('outil.transcript.lignes') as string[];
  return (
    <section id="outil" className="pj-piste nf-s3" data-scene data-theme="sombre" aria-labelledby="nf-h3" aria-describedby="nf-desc3">
      <div className="pj-calque">
        <h2 className="nf-h3" id="nf-h3">{t('outil.titre')}</h2>
        <p className="sr-only" id="nf-desc3">{t('outil.description')}</p>
        <p className="pj-mention nf-mention-plat">{t('outil.illustration')}</p>
        <div className="nf-legs" id="nf-legs">
          {legendes.map((l) => (
            <article key={l.t} className="nf-leg"><h3 className="nf-leg-t">{l.t}</h3><p className="nf-leg-d">{l.d}</p></article>
          ))}
        </div>
      </div>
      <ol className="nf-story">
        {legendes.map((l, i) => (
          <li key={l.t}>
            <div role="group" aria-label={vignettes[i]}><Telephone {...ETATS[i]} /></div>
            <h3 className="nf-leg-t">{l.t}</h3>
            <p className="nf-leg-d">{l.d}</p>
          </li>
        ))}
      </ol>
      <div className="nf-transcript">
        <h3>{t('outil.transcript.titre')}</h3>
        <ol>{lignes.map((l) => <li key={l}>{l}</li>)}</ol>
      </div>
    </section>
  );
}
