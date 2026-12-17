import { getTranslations } from 'next-intl/server';
import Ecran, { ETATS } from '../ecran';
import { Micro, Onde } from '../poste';

type Etape = { t: string; d: string; image: string };

/**
 * Scene 3: the tool at work, in four steps. Pinned: one screen, the steps follow the scroll (main.ts).
 * Flat (no pin): a storyboard, one frozen screen per step.
 */
export default async function Outil() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const etapes = t.raw('outil.etapes') as Etape[];
  const texte = (e: Etape) => <><h3 className="bb-leg-t">{e.t}</h3><p className="bb-leg-d">{e.d}</p></>;
  return (
    <section id="outil" className="pj-piste bb-s3" data-scene data-theme="sombre" aria-labelledby="bb-h3" aria-describedby="bb-desc3">
      <p className="sr-only" id="bb-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <h2 className="bb-titre3" id="bb-h3">{t('outil.titre')}</h2>
        <div className="bb-poste bb-poste3" aria-hidden="true">
          <Ecran etat={ETATS.reponse} />
          <div className="bb-prise"><Onde qui="vous" de="gauche" /><Micro /></div>
          <Onde qui="assistant" de="droite" />
        </div>
        <ol className="bb-legs" id="bb-legs">{etapes.map((e) => <li className="bb-leg" key={e.t}>{texte(e)}</li>)}</ol>
        <p className="pj-mention">{t('outil.illustration')}</p>
      </div>
      <ol className="bb-story">
        {etapes.map((e, i) => (
          <li key={e.t}>
            <div role="img" aria-label={e.image}><Ecran etat={Object.values(ETATS)[i]} /></div>
            <div>{texte(e)}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
