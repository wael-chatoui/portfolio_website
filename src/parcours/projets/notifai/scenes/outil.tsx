import { getTranslations } from 'next-intl/server';
import Telephone from '../telephone';

type Legende = { k: string; t: string; d: string };

// Frozen state of the phone for each of the six storyboard vignettes (flat mode) and for the pinned legends.
const ETATS = [
  { lk: 1, ch: 0, ag: 0, bd: 1, nd: 0, messages: 0 },
  { lk: 0, ch: 1, ag: 0, bd: 0, nd: 0, messages: 1 },
  { lk: 0, ch: 1, ag: 0, bd: 0, nd: 0, messages: 2 },
  { lk: 0, ch: 1, ag: 0, bd: 0, nd: 0, messages: 3 },
  { lk: 0, ch: 1, ag: 1, bd: 0, nd: 0, messages: 0 },
  { lk: 0, ch: 1, ag: 1, bd: 0, nd: 0, messages: 0 },
] as const;

/**
 * Scene 3: the tool at work. Pinned: legends and ruler follow the scroll (main.ts). Flat (no pin): a six-step
 * storyboard with one frozen phone per vignette, and a text transcript for assistive technology.
 */
export default async function Outil() {
  const t = await getTranslations('projet-notifai');
  const legendes = t.raw('outil.legendes') as Legende[];
  const vignettes = t.raw('outil.vignettes') as string[];
  const lignes = t.raw('outil.transcript.lignes') as string[];
  return (
    <section id="outil" className="pj-piste nf-s3" data-scene data-theme="sombre" aria-labelledby="nf-h3" aria-describedby="nf-desc3">
      <p className="sr-only" id="nf-desc3">{t('outil.description')}</p>
      {/* data-etiquette and data-illustration: the flat mode prints them above the storyboard (notifai.css, ::before and ::after) */}
      <div className="pj-calque" data-etiquette={`${t('outil.numero')} · ${t('outil.etiquette')}`} data-illustration={t('outil.illustrationPlat')}>
        <div className="nf-s3-tete">
          <p className="nf-num nf-num3 t-chiffre" aria-hidden="true" data-besoin="2">{t('outil.numero')}</p>
          <h2 className="nf-h3" id="nf-h3"><span className="etiquette nf-k">{t('outil.etiquette')}</span><span className="sr-only">{t('outil.suiteSr')}</span></h2>
        </div>
        <div className="nf-legs" id="nf-legs">
          {legendes.map((l, i) => (
            <article key={i} className="nf-leg" data-i={i}>
              <p className="etiquette nf-leg-k">{l.k}</p><h3 className="nf-leg-t">{l.t}</h3><p className="nf-leg-d">{l.d}</p>
            </article>
          ))}
        </div>
        <div className="nf-regle" id="nf-regle" aria-hidden="true">
          <i className="nf-regle-c" id="nf-regle-c" />
          {Array.from({ length: 7 }, (_, i) => <span key={i} className="nf-regle-n" />)}
        </div>
      </div>
      <ol className="nf-story">
        {legendes.map((l, i) => (
          <li key={i} className="nf-vig">
            <div className="nf-vig-tel" role="group" aria-label={vignettes[i]}>
              <Telephone {...ETATS[i]} />
            </div>
            <div className="nf-vig-t"><p className="etiquette nf-vig-k">{l.k}</p><h3 className="nf-leg-t">{l.t}</h3><p className="nf-leg-d">{l.d}</p></div>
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
