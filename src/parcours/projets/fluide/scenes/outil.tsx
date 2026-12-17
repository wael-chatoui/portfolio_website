import { getTranslations } from 'next-intl/server';
import Carte from '../carte';
import Rack from '../rack';

type Etape = { t: string; d: string };

// The four states of the card. `page`: what it shows (two steps on the same page follow each other without a fade).
// `fin`: how much of the step the card takes to play its part (main.ts) ; reading three sessions one by one takes longer.
const ETAPES = [
  { etape: 'saisir', page: 'seance', fin: 0.6 },
  { etape: 'lire', page: 'seance', fin: 0.5 },
  { etape: 'suivre', page: 'progression', fin: 0.74 },
  { etape: 'comprendre', page: 'progression', fin: 0.5 },
] as const;

/**
 * Scene 3: the tool at work, one title and one state of the card at a time. Pinned: the steps are stacked and the card, on its rack,
 * stays in place while its content changes. Flat (no pin): the four steps follow each other, each card in its final state.
 */
export default async function Outil() {
  const t = await getTranslations('projet-fluide');
  const etapes = t.raw('outil.etapes') as Etape[];
  return (
    <section id="outil" className="pj-piste fl-s3 fl-etage" data-scene data-theme="sombre" aria-labelledby="fl-h3" aria-describedby="fl-desc3">
      <h2 className="sr-only" id="fl-h3">{t('outil.titre')}</h2>
      <p className="sr-only" id="fl-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <ul className="fl-etapes">
          {etapes.map((e, i) => (
            <li key={e.t} className="fl-et" data-cadre="carte" data-page={ETAPES[i].page} data-fin={ETAPES[i].fin}>
              <div className="fl-et-txt">
                <h3 className="fl-t">{e.t}</h3>
                <p className="fl-p">{e.d}</p>
                <p className="pj-mention">{t('outil.illustration')}</p>
              </div>
              <div className="fl-face" aria-hidden="true">
                <div className="fl-pose"><Rack plus={i === 3} /><Carte etape={ETAPES[i].etape} /></div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
