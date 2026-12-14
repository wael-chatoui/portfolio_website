import { getTranslations } from 'next-intl/server';
import { Colle, Brouillon, Relit, Joue } from '../faces';

type Etape = { k: string; t: string; d: string };

/**
 * Scene 3: the tool at work, four steps. Pinned: one notebook page (the plateau) stays on the desk while the four
 * steps change on it; each step (text + mock-up) is stacked in the pinned layer and main.ts writes --v (presence)
 * and --t (inner progress) on it. Flat (no pin): the plateau is hidden and the four steps follow each other in
 * the page, each mock-up in its final state (--t: 1).
 */
export default async function Outil() {
  const t = await getTranslations('projet-motapli');
  const etapes = t.raw('outil.etapes') as Etape[];
  const puces = t.raw('outil.puces') as string[];
  const faces = [<Colle key="c" />, <Brouillon key="b" />, <Relit key="r" />, <Joue key="j" />];
  return (
    <section id="outil" className="pj-piste mp-s3 mp-etage" data-scene data-theme="papier" aria-labelledby="mp-h3" aria-describedby="mp-desc3">
      <p className="sr-only" id="mp-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <h2 className="mp-h3" id="mp-h3"><span className="etiquette mp-k">{t('outil.kicker')}</span><span className="sr-only">{t('outil.suiteSr')}</span></h2>
        <p className="mp-ill3 etiquette">{t('outil.illustration')}</p>
        <div className="mp-plateau" aria-hidden="true">
          <ol className="mp-chips">{puces.map((x) => <li key={x} className="mp-chip">{x}</li>)}</ol>
        </div>
        <ol className="mp-etapes">
          {etapes.map((e, i) => (
            <li key={i} className="mp-et" data-i={i}>
              <div className="mp-et-txt">
                <p className="etiquette mp-et-k">{e.k}</p>
                <h3 className="mp-et-t">{e.t}</h3>
                <p className="mp-et-d">{e.d}</p>
              </div>
              <div className="mp-face">{faces[i]}</div>
            </li>
          ))}
        </ol>
        <div className="pj-regle mp-regle" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => <span key={i} className="mp-regle-n" style={{ ['--k' as string]: i / 3 }} />)}
        </div>
      </div>
    </section>
  );
}
