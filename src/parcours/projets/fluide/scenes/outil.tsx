import { getTranslations } from 'next-intl/server';
import Carte from '../carte';

type Legende = { k: string; t: string; d: string };

/**
 * Scene 3: the tool at work. Pinned: the live card (in the fixed layer) follows the scroll and the legends take turns.
 * Flat: four frozen cards, one per legend.
 */
export default async function Outil() {
  const t = await getTranslations('projet-fluide');
  const leg = t.raw('outil.legendes') as Legende[];
  const etats = [
    { vue: 'log', reps: 12, tab: 'exo' },
    { vue: 'log', reps: 12, tab: 'muscle' },
    { vue: 'prog', sel: 2 },
    { vue: 'prog', sel: 2 },
  ] as const;
  return (
    <section id="outil" className="pj-piste fl-s3" data-scene data-theme="sombre" aria-labelledby="fl-h3" aria-describedby="fl-desc3">
      <p className="sr-only" id="fl-desc3">{t('outil.description')}</p>
      <div className="pj-calque" data-etiquette={t('outil.etiquette')}>
        <h2 className="fl-h3" id="fl-h3"><span className="etiquette fl-k">{t('outil.etiquette')}</span></h2>
        <div className="fl-legs" id="fl-legs">
          {leg.map((l, i) => (
            <article key={i} className="fl-leg" data-i={i}>
              <p className="etiquette fl-leg-k">{l.k}</p><h3 className="fl-leg-t">{l.t}</h3><p className="fl-leg-d">{l.d}</p>
            </article>
          ))}
        </div>
        <div className="pj-regle fl-regle" id="fl-regle" aria-hidden="true"><i className="fl-regle-c" /></div>
      </div>
      <ol className="fl-story">
        {leg.map((l, i) => (
          <li key={i} className="fl-vig">
            <div className="fl-vig-c" aria-hidden="true"><Carte {...etats[i]} /></div>
            <div className="fl-vig-t"><p className="etiquette fl-leg-k">{l.k}</p><h3 className="fl-leg-t">{l.t}</h3><p className="fl-leg-d">{l.d}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
