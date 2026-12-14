import { getTranslations } from 'next-intl/server';
import { CHIFFRES, Monde, vars, type Match } from './commun';

/** Scene 3: from the scoreboard to the spreadsheet. Flaps open, bars rise, rows slide into the sheet. */
export default async function Outil() {
  const t = await getTranslations('projet-flashscore');
  const matchs = t.raw('matchs') as Match[];
  const pas = t.raw('outil.pas') as { t: string; d: string }[];
  const sr = (s: string) => <span className="sr-only">{s}</span>;
  return (
    <section id="outil" className="pj-piste fs-s3" data-scene data-theme="sombre" aria-labelledby="fs-h3" aria-describedby="fs-desc3">
      <p className="sr-only" id="fs-desc3">{t('outil.description')}</p>
      <div className="pj-calque" id="fs-c3">
        <Monde />
        <div className="fs-s3-in">
          <div className="fs-tete">
            <div className="fs-tete-g">
              <p className="etiquette fs-k">{t('outil.kicker')}</p>
              <h2 className="fs-titre3" id="fs-h3">{t('outil.titre')}</h2>
            </div>
            <p className="fs-horloge" id="fs-horloge" aria-hidden="true"><span className="etiquette">{t('outil.minute')}</span><b id="fs-min">90</b><i>’</i></p>
          </div>
          <ol className="fs-pas" id="fs-pas">
            {pas.map((p, i) => (
              <li className="fs-pa on" key={i}><span className="fs-pa-t"><b>{i + 1}</b>{p.t}</span><span className="fs-pa-d">{p.d}</span></li>
            ))}
          </ol>
          <div className="fs-pan" id="fs-pan">
            <div className="fs-tab" id="fs-tab" aria-hidden="true">
              <div className="fs-tab-bar"><span className="etiquette">{t('outil.tableau.ligue')}</span><span className="fs-tab-l etiquette"><i />{t('outil.tableau.direct')}</span></div>
              <div className="fs-tab-en etiquette">
                <span>{t('outil.tableau.heure')}</span><span>{t('outil.tableau.match')}</span>
                <span className="fs-en-g"><em>{t('outil.tableau.equipeA')}</em><em>{t('outil.tableau.equipeB')}</em><em>{t('outil.tableau.duel')}</em></span>
              </div>
              <ol className="fs-lgs" id="fs-lgs">
                {matchs.map((m, k) => (
                  <li className="fs-lg" style={vars({ '--k': k })} key={k}>
                    <span className="fs-h">{m.heure}</span>
                    <span className="fs-eq"><b>{m.a}</b><b>{m.b}</b></span>
                    <span className="fs-grs">
                      {[0, 3, 6].map((g) => (
                        <span className="fs-gr" key={g}>{CHIFFRES[k].slice(g, g + 3).map((v, i) => <i key={i} style={vars({ '--v': v })} />)}</span>
                      ))}
                    </span>
                  </li>
                ))}
              </ol>
              <i className="fs-scan" id="fs-scan" />
              <div className="fs-tab-pied etiquette"><span>{t('outil.tableau.sets')}</span><span>{t('outil.tableau.sport')}</span></div>
              <i className="pj-coin c1" /><i className="pj-coin c2" /><i className="pj-coin c3" /><i className="pj-coin c4" />
            </div>
            <div className="fs-feu" id="fs-feu">
              <div className="fs-feu-bar"><span className="fs-fx-b etiquette">fx</span><span className="etiquette">{t('outil.feuille.barre')}</span></div>
              <table className="fs-feuille" id="fs-feuille">
                <caption className="sr-only">{t('outil.feuille.legende')}</caption>
                <colgroup><col className="c-r" /><col className="c-h" /><col className="c-e" /><col className="c-e" />{Array.from({ length: 9 }, (_, i) => <col className="c-n" key={i} />)}</colgroup>
                <thead>
                  <tr className="fs-lettres" aria-hidden="true"><th />{'ABCDEFGHIJKL'.split('').map((l) => <th key={l}>{l}</th>)}</tr>
                  <tr className="fs-gr1">
                    <th />
                    <th scope="col" rowSpan={2}>{t('outil.feuille.heure')}</th>
                    <th scope="colgroup" colSpan={2} rowSpan={2}>{t('outil.feuille.match')}</th>
                    <th scope="colgroup" colSpan={3}><span aria-hidden="true">{t('outil.feuille.equipeA')}</span>{sr(t('outil.feuille.equipeASr'))}</th>
                    <th scope="colgroup" colSpan={3}><span aria-hidden="true">{t('outil.feuille.equipeB')}</span>{sr(t('outil.feuille.equipeBSr'))}</th>
                    <th scope="colgroup" colSpan={3}><span aria-hidden="true">{t('outil.feuille.duel')}</span>{sr(t('outil.feuille.duelSr'))}</th>
                  </tr>
                  <tr className="fs-gr2">
                    <th />
                    {Array.from({ length: 9 }, (_, i) => (
                      <th scope="col" key={i}>{(i % 3) + 3}{sr(t('outil.feuille.sets'))}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matchs.map((m, k) => (
                    <tr style={vars({ '--k': k })} key={k}>
                      <th scope="row">{k + 2}</th>
                      <td className="h">{m.heure}</td>
                      <td className="e"><span aria-hidden="true">{m.ca}</span>{sr(m.a)}</td>
                      <td className="e"><span aria-hidden="true">{m.cb}</span>{sr(m.b)}</td>
                      {CHIFFRES[k].map((v, i) => <td className="n" key={i}>{v}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="fs-feu-pied etiquette"><span className="fs-onglet-f">{t('outil.feuille.sport')}</span><span>{t('outil.feuille.pied')}</span></p>
            </div>
            <div className="fs-vols" id="fs-vols" aria-hidden="true">
              {CHIFFRES.map((c, k) => (
                <i className="fs-vol" style={vars({ '--k': k })} key={k}>{c.map((v, i) => <i key={i} style={vars({ '--v': v })} />)}</i>
              ))}
            </div>
          </div>
          <p className="fs-ill fs-ill3 etiquette"><i className="fs-led" aria-hidden="true" />{t('outil.illustration')}</p>
        </div>
      </div>
    </section>
  );
}
