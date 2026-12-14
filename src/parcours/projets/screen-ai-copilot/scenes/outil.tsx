import { getTranslations } from 'next-intl/server';
import Ecran from '../ecran';

type Legende = { k: string; t: string; d: string };
type Vignette = { label: string; d?: string };

// Frozen state of the screen for each of the four storyboard vignettes (flat mode).
const ETATS = [
  { '--vl': '0', '--on': '1', '--q': '1', '--cap': '0', '--ask': '0', '--t': '4', '--dim': '0', '--bur': '1' },
  { '--vl': '0', '--on': '1', '--q': '1', '--cap': '0.5', '--ask': '0', '--t': '5', '--dim': '0.25', '--bur': '1' },
  { '--vl': '0', '--on': '1', '--q': '1', '--cap': '1', '--ask': '1', '--t': '6', '--dim': '0.6', '--bur': '1' },
  { '--vl': '0', '--on': '1', '--q': '1', '--cap': '1', '--ask': '0', '--t': '9', '--dim': '0', '--bur': '1' },
];

/**
 * Scene 3: the tool at work. Pinned: legends and ruler follow the scroll (main.ts). Flat (no pin): a four-step
 * storyboard with one frozen screen per vignette.
 */
export default async function Outil() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const legendes = t.raw('outil.legendes') as Legende[];
  const vignettes = t.raw('outil.vignettes') as Vignette[];
  return (
    <section id="outil" className="pj-piste bb-s3" data-scene data-theme="sombre" aria-labelledby="bb-h3" aria-describedby="bb-desc3">
      <p className="sr-only" id="bb-desc3">{t('outil.description')}</p>
      {/* data-etiquette and data-illustration: the flat mode prints them above the storyboard (screen-ai-copilot.css, ::before and ::after) */}
      <div className="pj-calque" data-etiquette={`${t('outil.numero')} · ${t('outil.etiquette')}`} data-illustration={t('outil.illustrationPlat')}>
        <div className="bb-s3-tete">
          <p className="bb-num bb-num3 t-chiffre" aria-hidden="true">{t('outil.numero')}</p>
          <h2 className="bb-h3" id="bb-h3"><span className="etiquette bb-k">{t('outil.etiquette')}</span><span className="sr-only">{t('outil.suiteSr')}</span></h2>
        </div>
        <div className="bb-legs" id="bb-legs">
          {legendes.map((l, i) => (
            <article key={i} className="bb-leg" data-i={i}>
              <p className="etiquette bb-leg-k">{l.k}</p><h3 className="bb-leg-t">{l.t}</h3><p className="bb-leg-d">{l.d}</p>
            </article>
          ))}
        </div>
        <div className="bb-regle pj-regle" id="bb-regle" aria-hidden="true">
          <i className="bb-regle-c" id="bb-regle-c" />
          {Array.from({ length: 5 }, (_, i) => <span key={i} className="bb-regle-n" />)}
        </div>
      </div>
      <ol className="bb-story">
        {vignettes.map((v, i) => (
          <li key={i} className="bb-vig">
            <div className="bb-vig-e" role="group" aria-label={v.label}><Ecran etat={ETATS[i]} /></div>
            <div className="bb-vig-t"><p className="etiquette bb-vig-k">{legendes[i].k}</p><h3 className="bb-leg-t">{legendes[i].t}</h3><p className="bb-leg-d">{v.d ?? legendes[i].d}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
