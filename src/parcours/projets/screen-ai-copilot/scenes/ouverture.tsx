import { getTranslations } from 'next-intl/server';
import Ecran, { ETATS } from '../ecran';
import { Micro, Onde } from '../poste';

/** Scene 1: the name, one sentence, and the tool at work on the desk: the question went in by the microphone, the answer is on the screen. */
export default async function Ouverture() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const titre = t.raw('ouverture.titre') as string[];
  return (
    <section id="ouverture" className="bb-s1" data-scene data-theme="sombre" aria-labelledby="bb-h1">
      <div className="bb-s1-txt">
        <h1 className="bb-titre" id="bb-h1"><span>{titre[0]}</span> <span>{titre[1]}</span></h1>
        <p className="bb-lede">{t('ouverture.lede')}</p>
        <p className="pj-infos">{(t.raw('ouverture.infos') as string[]).map((l) => <span key={l}>{l}</span>)}</p>
      </div>
      <div className="bb-poste" role="img" aria-label={t('ouverture.image')}>
        <Ecran etat={ETATS.reponse} principal />
        <i className="bb-pied" />
        <div className="bb-prise"><Onde qui="vous" de="gauche" /><Micro /></div>
      </div>
      <p className="bb-cue" aria-hidden="true">{t('ouverture.defiler')}</p>
    </section>
  );
}
