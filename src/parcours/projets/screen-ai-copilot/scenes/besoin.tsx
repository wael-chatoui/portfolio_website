import { getTranslations } from 'next-intl/server';
import type { CSSProperties } from 'react';

/** Scene 2: the need. Four sample questions appear one after the other with a voice wave. */
export default async function Besoin() {
  const t = await getTranslations('projet-screen-ai-copilot');
  const questions = t.raw('besoin.questions') as string[];
  return (
    <section id="besoin" className="pj-piste bb-s2" data-scene data-theme="sombre" aria-labelledby="bb-h2">
      <div className="pj-calque">
        <div className="bb-s2-txt">
          <p className="etiquette bb-k">{t('besoin.kicker')}</p>
          <h2 className="bb-titre2" id="bb-h2">{t('besoin.titre')}</h2>
          <p className="bb-lede">{t('besoin.lede')}</p>
        </div>
        <div className="bb-s2-v">
          <p className="etiquette bb-voix-k">{t('besoin.questionsTitre')}</p>
          <ul className="bb-voix" id="bb-voix">
            {questions.map((q, i) => (
              <li key={i} style={{ '--i': i } as CSSProperties}>
                <span className="bb-onde" aria-hidden="true"><i /><i /><i /><i /><i /></span><q lang="en">{q}</q>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
