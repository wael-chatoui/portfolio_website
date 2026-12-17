import { getTranslations } from 'next-intl/server';
import { Monde, vars, type Match } from './commun';

/** Rows of the moving fixture cards behind the text: [direction, index of the first match], 10 cards each. */
const LIGNES: [string, number][] = [['g', 0], ['d', 2], ['g', 4], ['d', 1]];
/** Head-to-head pages (the five first fixtures): widths of the name bars and the four scores. */
const PAGES = [
  { n: [72, 58, 66, 50], s: ['3–1', '3–0', '2–3', '3–2'] },
  { n: [58, 66, 50, 72], s: ['3–0', '3–1', '3–2', '0–3'] },
  { n: [66, 50, 72, 58], s: ['1–3', '3–2', '3–0', '3–1'] },
  { n: [50, 72, 58, 66], s: ['3–2', '2–3', '3–1', '3–0'] },
  { n: [72, 58, 66, 50], s: ['3–0', '3–0', '1–3', '3–2'] },
];
/** The eight tabs that open one after the other (match index). */
const ONGLETS = [0, 1, 2, 3, 4, 5, 0, 1];

/** Scene 2: every match needs its own page. Cards scroll, head-to-head pages stack, tabs pile up. */
export default async function Besoin() {
  const t = await getTranslations('projet-flashscore');
  const matchs = t.raw('matchs') as Match[];
  return (
    <section id="besoin" className="pj-piste fs-s2" data-scene data-theme="sombre" aria-labelledby="fs-h2">
      <div className="pj-calque" id="fs-c2">
        <Monde />
        <div className="fs-fond2" aria-hidden="true" id="fs-fond2">
          {LIGNES.map(([sens, debut], l) => (
            <div className={`fs-ligne ${sens}`} key={l}>
              <div className="fs-defil">
                {Array.from({ length: 10 }, (_, i) => {
                  const m = matchs[(debut + i) % matchs.length];
                  return <span className="fs-mc" key={i}><b>{m.heure}</b><span>{m.ca}<em>/</em>{m.cb}</span><u>?·?·?</u></span>;
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="fs-s2-txt">
          <p className="etiquette fs-k">{t('besoin.kicker')}</p>
          <h2 className="fs-titre2" id="fs-h2">{t('besoin.titre')}</h2>
          <p className="fs-lede2">{t('besoin.lede')}</p>
          <p className="fs-ill fs-ill2">{t('besoin.illustration')}</p>
        </div>
        <div className="fs-pages" id="fs-pages" aria-hidden="true">
          {PAGES.map((p, k) => (
            <div className="fs-pg" style={vars({ '--k': k })} key={k}>
              <div className="fs-pg-b"><i /><i /><i /><span>{t('besoin.pageNom')} · {matchs[k].ca}·{matchs[k].cb}</span></div>
              <p className="fs-pg-t etiquette">{t('besoin.pageTitre')}</p>
              <ul>
                {p.n.map((w, i) => <li key={i}><span className="fs-pg-n" style={vars({ '--w': `${w}%` })} /><b>{p.s[i]}</b></li>)}
              </ul>
            </div>
          ))}
        </div>
        <ol className="fs-onglets" id="fs-onglets" aria-hidden="true">
          {ONGLETS.map((m, k) => (
            <li className="fs-og" style={vars({ '--k': k })} key={k}><i /><span>{matchs[m].ca}·{matchs[m].cb}</span></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
