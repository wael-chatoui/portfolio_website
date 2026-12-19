import { getTranslations } from 'next-intl/server';
import { Barres, CHIFFRES, vars, type Match } from './commun';

/** Scene 3: every match becomes a row. Flaps open, bars rise, rows slide into the spreadsheet. */
export default async function Outil() {
  const t = await getTranslations('projet-flashscore');
  const matchs = t.raw('matchs') as Match[];
  const pas = t.raw('outil.pas') as { t: string; d: string }[];
  const sr = (s: string) => <span className="sr-only">{s}</span>;
  return (
    <section id="outil" className="pj-piste fs-s3" data-scene data-theme="sombre" aria-labelledby="fs-h3" aria-describedby="fs-desc3">
      <p className="sr-only" id="fs-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <div className="fs-s3-in">
          <h2 className="fs-titre3" id="fs-h3">{t('outil.titre')}</h2>
          <ol className="fs-pas" id="fs-pas">
            {pas.map((p, i) => (
              <li className="fs-pa on" key={i}><span className="fs-pa-t"><b>{i + 1}</b>{p.t}</span><span className="fs-pa-d">{p.d}</span></li>
            ))}
          </ol>
          <div className="fs-pan" id="fs-pan">
            <div className="fs-tab" id="fs-tab" aria-hidden="true">
              <div className="fs-tab-bar"><b>{t('outil.tableau.titre')}</b><span>{t('outil.tableau.sport')}</span></div>
              <div className="fs-tab-en">
                <span>{t('outil.tableau.heure')}</span><span>{t('outil.tableau.match')}</span>
                <span className="fs-en-g"><span>{t('outil.tableau.equipeA')}</span><span>{t('outil.tableau.equipeB')}</span><span>{t('outil.tableau.duel')}</span></span>
              </div>
              <ol className="fs-lgs" id="fs-lgs">
                {matchs.map((m, k) => (
                  <li className="fs-lg" key={k}>
                    <span className="fs-h">{m.heure}</span>
                    <span className="fs-eq"><b>{m.a}</b><b>{m.b}</b></span>
                    <Barres k={k} />
                  </li>
                ))}
              </ol>
              <i className="fs-scan" id="fs-scan" />
              <p className="fs-tab-pied">{t('outil.tableau.legende')}</p>
            </div>
            <div className="fs-feu">
              <p className="fs-feu-bar">{t('outil.feuille.titre')}</p>
              <table className="fs-feuille" id="fs-feuille">
                <caption className="sr-only">{t('outil.feuille.legende')}</caption>
                <colgroup><col className="c-r" /><col className="c-h" /><col className="c-e" /><col className="c-e" />{Array.from({ length: 9 }, (_, i) => <col className="c-n" key={i} />)}</colgroup>
                <thead>
                  <tr className="fs-lettres" aria-hidden="true"><th />{'ABCDEFGHIJKL'.split('').map((l) => <th key={l}>{l}</th>)}</tr>
                  <tr className="fs-gr1">
                    <th />
                    <th scope="col" rowSpan={2}>{t('outil.feuille.heure')}</th>
                    <th scope="colgroup" colSpan={2} rowSpan={2}>{t('outil.feuille.match')}</th>
                    <th scope="colgroup" colSpan={3}><span aria-hidden="true">{t('outil.tableau.equipeA')}</span>{sr(t('outil.feuille.equipeASr'))}</th>
                    <th scope="colgroup" colSpan={3}><span aria-hidden="true">{t('outil.tableau.equipeB')}</span>{sr(t('outil.feuille.equipeBSr'))}</th>
                    <th scope="colgroup" colSpan={3}><span aria-hidden="true">{t('outil.tableau.duel')}</span>{sr(t('outil.feuille.duelSr'))}</th>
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
                    <tr key={k}>
                      <th scope="row">{k + 2}</th>
                      <td className="h">{m.heure}</td>
                      <td className="e"><span aria-hidden="true">{m.ca}</span>{sr(m.a)}</td>
                      <td className="e"><span aria-hidden="true">{m.cb}</span>{sr(m.b)}</td>
                      {CHIFFRES[k].map((v, i) => <td className="n" key={i}>{v}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="fs-feu-pied"><span>{t('outil.tableau.sport')}</span></p>
            </div>
            <div className="fs-vols" aria-hidden="true">
              {CHIFFRES.map((c, k) => (
                <i className="fs-vol" key={k}>{c.map((v, i) => <i key={i} style={vars({ '--v': v })} />)}</i>
              ))}
            </div>
          </div>
          <p className="pj-mention">{t('outil.illustration')}</p>
        </div>
      </div>
    </section>
  );
}
