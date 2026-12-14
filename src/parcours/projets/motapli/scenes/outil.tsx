import { getTranslations } from 'next-intl/server';
import { Colle, Brouillon, Relit, Joue } from '../faces';

type Etape = { k: string; t: string; d: string };

/**
 * Scene 3: the tool at work, at the teacher's desk once the lesson is over (evening, lamp on). Pinned: the laptop stays
 * on the desk and the first three steps change on its screen; the fourth rises in front of it as the student's phone.
 * Each step (text + mock-up) is stacked in the pinned layer and main.ts writes --v (presence) and --t (inner progress).
 * Flat (no pin): the desk is hidden and the four steps follow each other in the page, each mock-up in its final state.
 */
export default async function Outil() {
  const t = await getTranslations('projet-motapli');
  const etapes = t.raw('outil.etapes') as Etape[];
  const puces = t.raw('outil.puces') as string[];
  const faces = [<Colle key="c" />, <Brouillon key="b" />, <Relit key="r" />, <Joue key="j" />];
  return (
    <section id="outil" className="pj-piste mp-s3 mp-etage" data-scene data-theme="sombre" aria-labelledby="mp-h3" aria-describedby="mp-desc3">
      <p className="sr-only" id="mp-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <div className="mp-atelier" aria-hidden="true">
          <i className="mp-mur3" /><i className="mp-fen3" /><i className="mp-lampe3" /><i className="mp-cone3" />
          <i className="mp-bureau3" />
          <i className="mp-pc-ecran" /><i className="mp-pc-base" />
          <ol className="mp-chips">{puces.map((x) => <li key={x} className="mp-chip">{x}</li>)}</ol>
          <i className="mp-carnet" /><span className="mp-mug"><i /><i /></span><i className="mp-stylo3" />
          <i className="mp-reflet" />
        </div>
        <h2 className="mp-h3" id="mp-h3"><span className="etiquette mp-k">{t('outil.kicker')}</span><span className="sr-only">{t('outil.suiteSr')}</span></h2>
        <p className="mp-ill3 etiquette">{t('outil.illustration')}</p>
        <ol className="mp-etapes">
          {etapes.map((e, i) => (
            <li key={i} className="mp-et" data-i={i}>
              <div className="mp-et-txt">
                <p className="etiquette mp-et-k">{e.k}</p>
                <h3 className="mp-et-t">{e.t}</h3>
                <p className="mp-et-d">{e.d}</p>
              </div>
              <div className={i === 3 ? 'mp-face mp-f-tel3' : 'mp-face mp-f-pc'}>{faces[i]}</div>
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
