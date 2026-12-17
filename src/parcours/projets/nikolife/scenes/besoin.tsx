import { Fragment } from 'react';
import { getTranslations } from 'next-intl/server';

/** Scene 2: the need, three lines that light up one after the other while a car drives through. */
export default async function Besoin() {
  const t = await getTranslations('projet-nikolife');
  const lignes = t.raw('besoin.titre') as string[];
  return (
    <section id="besoin" className="pj-piste nk-s2" data-scene data-theme="sombre" aria-labelledby="nk-h2">
      <div className="pj-calque">
        <h2 className="nk-titre2" id="nk-h2">
          {lignes.map((l, i) => (
            <Fragment key={i}><span className="nk-ln">{l}</span>{i < lignes.length - 1 ? ' ' : null}</Fragment>
          ))}
        </h2>
      </div>
    </section>
  );
}
