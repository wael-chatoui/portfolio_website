import { getTranslations } from 'next-intl/server';
import { Micro, Onde } from '../poste';

/** Scene 2: the need. Four sample questions, asked out loud at the microphone. */
export default async function Besoin() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const questions = t.raw('besoin.questions') as string[];
  return (
    <section id="besoin" className="pj-piste bb-s2" data-scene data-theme="sombre" aria-labelledby="bb-h2">
      <div className="pj-calque">
        <div className="bb-s2-txt">
          <h2 className="bb-titre2" id="bb-h2">{t('besoin.titre')}</h2>
          <p className="bb-lede">{t('besoin.lede')}</p>
        </div>
        <Micro />
        <ul className="bb-voix" id="bb-voix">
          {questions.map((q) => <li key={q}><Onde qui="vous" de="gauche" /><q lang="en">{q}</q></li>)}
        </ul>
      </div>
    </section>
  );
}
