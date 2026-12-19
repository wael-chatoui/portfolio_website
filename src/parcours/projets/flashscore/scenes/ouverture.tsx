import { getTranslations } from 'next-intl/server';
import Apercu from './apercu';
import { Tuile } from './commun';

/** Scene 1: the name on the flaps of a scoreboard, one sentence, and the tool itself: the day's matches and the filled spreadsheet. */
export default async function Ouverture() {
  const t = await getTranslations('projet-flashscore');
  const mots = t.raw('ouverture.mots') as string[];
  const avant = (k: number) => mots.slice(0, k).join('').length;
  return (
    <section id="ouverture" className="fs-s1" data-scene data-theme="sombre" aria-labelledby="fs-h1">
      <div className="fs-s1-txt">
        <h1 className="fs-titre" id="fs-h1">
          <span className="sr-only">{t('ouverture.titre')}</span>
          <span className="fs-mots" aria-hidden="true">
            {mots.map((m, k) => (
              <span className="fs-mot" key={m}>{[...m].map((c, i) => <Tuile key={i} c={c} i={avant(k) + i} />)}</span>
            ))}
          </span>
        </h1>
        <p className="fs-lede">{t('ouverture.lede')}</p>
        <p className="fs-statut">{t('ouverture.statut')}</p>
        <p className="pj-infos">{(t.raw('ouverture.infos') as string[]).map((l) => <span key={l}>{l}</span>)}</p>
      </div>
      <Apercu />
      <p className="fs-cue" aria-hidden="true">{t('ouverture.defiler')}</p>
    </section>
  );
}
