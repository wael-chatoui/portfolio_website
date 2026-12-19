import { getTranslations } from 'next-intl/server';
import { Barres, CHIFFRES, vars, type Match } from './commun';

/**
 * The tool in one picture (opening): the day's matches on the scoreboard, and the same matches, row for row, in the spreadsheet.
 * Same fictional data as scene 3. Sized in container units, so it stays readable from a phone to a large screen;
 * narrow, the two panels stack and show four matches. [data-ecran]: the thumbnail of the home list grows into this element.
 */
export default async function Apercu() {
  const t = await getTranslations('projet-flashscore');
  const matchs = t.raw('matchs') as Match[];
  const groupes = [t('outil.tableau.equipeA'), t('outil.tableau.equipeB'), t('outil.tableau.duel')];
  return (
    // transition.js names this element before hydration (view-transition-name)
    <div className="fs-ecran" id="fs-ecran" data-ecran role="img" aria-label={t('ouverture.image')} suppressHydrationWarning>
      <div className="fs-ap" aria-hidden="true">
        <div className="fs-ap-tab">
          <div className="fs-ap-tete">
            <b>{t('outil.tableau.titre')}</b>
            <span className="fs-ap-leg">{t('outil.tableau.legende')}</span>
            <span className="fs-ap-gr">{groupes.map((g) => <span key={g}>{g}</span>)}</span>
          </div>
          {matchs.map((m, k) => (
            <div className="fs-ap-l" key={m.ca}>
              <span className="fs-ap-h">{m.heure}</span>
              <span className="fs-eq"><b>{m.a}</b><b>{m.b}</b></span>
              <Barres k={k} />
            </div>
          ))}
        </div>
        <div className="fs-ap-feu">
          <div className="fs-ap-nom">{t('outil.feuille.titre')}</div>
          <div className="fs-ap-r fs-ap-lettres"><i />{[...'ABCDEFGHIJKL'].map((l) => <i key={l}>{l}</i>)}</div>
          <div className="fs-ap-r fs-ap-gr2"><i /><i>{t('outil.feuille.heure')}</i><i className="w2">{t('outil.feuille.match')}</i>{groupes.map((g) => <i className="w3" key={g}>{g}</i>)}</div>
          <div className="fs-ap-r fs-ap-sets"><i /><i /><i className="w2" />{Array.from({ length: 9 }, (_, i) => <i key={i}>{(i % 3) + 3}</i>)}</div>
          {matchs.map((m, k) => (
            <div className="fs-ap-r fs-ap-v" style={vars({ '--k': k })} key={m.ca}>
              <i>{k + 2}</i><b className="h">{m.heure}</b><b>{m.ca}</b><b>{m.cb}</b>
              {CHIFFRES[k].map((v, i) => <b className="n" key={i}>{v}</b>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
