import { Fragment } from 'react';
import { getTranslations } from 'next-intl/server';

/** Scene 2: the need, three lines lit one after the other by the headlights of a car. */
export default async function Besoin() {
  const t = await getTranslations('projet-nikolife');
  const lignes = t.raw('besoin.titre') as string[];
  return (
    <section id="besoin" className="pj-piste nk-s2" data-scene data-theme="sombre" aria-labelledby="nk-h2">
      <div className="pj-calque">
        <div className="nk-s2-txt" id="nk-s2-txt">
          <p className="etiquette nk-k">{t('besoin.kicker')}</p>
          <h2 className="nk-titre2" id="nk-h2">
            {lignes.map((l, i) => (
              <Fragment key={i}><span className="nk-ln">{l}</span>{i < lignes.length - 1 ? ' ' : null}</Fragment>
            ))}
          </h2>
        </div>
      </div>
      <div className="nk-s2-plat" aria-hidden="true">
        <div className="nk-vf nk-vf-1"><span className="nk-vf-s" /><svg className="nk-voit nk-vf-car" viewBox="0 0 1200 440" aria-hidden="true" focusable="false"><use href="#nk-car-6" /></svg></div>
      </div>
    </section>
  );
}
