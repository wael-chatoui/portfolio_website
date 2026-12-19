import { getTranslations } from 'next-intl/server';
import { Brouillon, Colle, Joue, Ordinateur, Relit, Telephone } from '../faces';

type Etape = { t: string; d: string };

/**
 * Scene 3: the tool, step by step: three screens of the teacher's laptop, then the student's phone.
 * Pinned: the four steps (text + mock-up) are stacked in the layer and main.ts writes --vt (text), --v (mock-up) and --t (inner progress).
 * Flat (no pin): the four steps follow each other in the page, each mock-up in its final state.
 */
export default async function Outil() {
  const t = await getTranslations('projet-motapli');
  const etapes = t.raw('outil.etapes') as Etape[];
  const faces = [
    <Ordinateur key="c"><Colle /></Ordinateur>,
    <Ordinateur key="b"><Brouillon /></Ordinateur>,
    <Ordinateur key="r"><Relit /></Ordinateur>,
    <Telephone key="j"><Joue /></Telephone>,
  ];
  return (
    <section id="outil" className="pj-piste mp-s3 mp-etage" data-scene data-theme="papier" aria-labelledby="mp-h3" aria-describedby="mp-desc3">
      <h2 className="sr-only" id="mp-h3">{t('outil.titre')}</h2>
      <p className="sr-only" id="mp-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <ol className="mp-etapes">
          {etapes.map((e, i) => (
            <li key={e.t} className="mp-et" data-cadre={i < 3 ? 'pc' : 'tel'}>
              <div className="mp-et-txt">
                <h3 className="mp-t">{e.t}</h3>
                <p className="mp-p">{e.d}</p>
                <p className="pj-mention">{t('outil.illustration')}</p>
              </div>
              <div className="mp-face" aria-hidden="true">{faces[i]}</div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
