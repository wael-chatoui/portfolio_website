import { getTranslations } from 'next-intl/server';
import { vars, type Match } from './commun';

/** Head-to-head pages of the five first fixtures: index of the opponent met in each past match, and the score. */
const PAGES: [number, string][][] = [
  [[1, '3–1'], [2, '3–0'], [3, '2–3'], [4, '3–2']],
  [[2, '3–0'], [3, '3–1'], [4, '3–2'], [5, '0–3']],
  [[3, '1–3'], [4, '3–2'], [5, '3–0'], [0, '3–1']],
  [[4, '3–2'], [5, '2–3'], [0, '3–1'], [1, '3–0']],
  [[5, '3–0'], [0, '3–0'], [1, '1–3'], [2, '3–2']],
];

/** Scene 2: every match has its own page. The head-to-head pages pile up, one per match. */
export default async function Besoin() {
  const t = await getTranslations('projet-flashscore');
  const matchs = t.raw('matchs') as Match[];
  return (
    <section id="besoin" className="pj-piste fs-s2" data-scene data-theme="sombre" aria-labelledby="fs-h2">
      <div className="pj-calque">
        <div className="fs-s2-txt">
          <h2 className="fs-titre2" id="fs-h2">{t('besoin.titre')}</h2>
          <p className="fs-lede2">{t('besoin.lede')}</p>
          <p className="pj-mention">{t('besoin.illustration')}</p>
        </div>
        <div className="fs-pages" aria-hidden="true">
          {PAGES.map((p, k) => (
            <div className="fs-pg" style={vars({ '--k': k })} key={k}>
              <p className="fs-pg-b">{matchs[k].a} · {matchs[k].b}</p>
              <p className="fs-pg-t">{t('besoin.pageTitre')}</p>
              <ul>
                {p.map(([adv, score]) => <li key={adv}><span>{matchs[k].a} · {matchs[adv].b}</span><b>{score}</b></li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
