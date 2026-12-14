import { getTranslations } from 'next-intl/server';
import { Monde, Tuile, vars, type Match } from './commun';

const MESURES = [
  { x: 24, y: 46, h: 20 }, { x: 42, y: 36, h: 30 }, { x: 60, y: 42, h: 24 },
  { x: 78, y: 28, h: 38, hot: true }, { x: 96, y: 38, h: 28 }, { x: 114, y: 32, h: 34 },
];

/** Scene 1: the stadium in the dark, the flap scoreboard (title, ticker, drawing screen), lede and status. */
export default async function Ouverture() {
  const t = await getTranslations('projet-flashscore');
  const matchs = t.raw('matchs') as Match[];
  const mots = t.raw('ouverture.mots') as string[];
  const sous = t('ouverture.sous');
  const debut = [0, mots[0].length];
  return (
    <section id="ouverture" className="pj-piste fs-s1" data-scene data-theme="sombre" aria-labelledby="fs-h1">
      <div className="pj-calque" id="fs-c1">
        <Monde complet />
        <div className="fs-s1-in">
          <div className="fs-tableau" id="fs-tableau">
            <i className="fs-cable fs-cable-g" /><i className="fs-cable fs-cable-d" />
            <div className="fs-tableau-in">
              <div className="fs-s1-titre">
                <h1 className="fs-titre" id="fs-h1">
                  <span className="sr-only">{t('ouverture.titre')}</span>
                  <span className="fs-mots" aria-hidden="true">
                    {mots.map((m, k) => (
                      <span className="fs-mot" key={k}>
                        {[...m].map((c, i) => <Tuile key={i} c={c} i={debut[k] + i} />)}
                      </span>
                    ))}
                  </span>
                </h1>
                <p className="fs-sous" aria-hidden="true">
                  <span className="fs-mot fs-mot-p">
                    {[...sous].map((c, i) => <Tuile key={i} c={c} i={10 + i} p />)}
                  </span>
                </p>
                <ul className="fs-tick" aria-hidden="true">
                  {matchs.slice(0, 3).map((m, k) => (
                    <li className="fs-tk" style={vars({ '--k': k })} key={k}><span>{m.heure}</span> {m.ca} <em>vs</em> {m.cb}</li>
                  ))}
                </ul>
              </div>
              {/* transition.js names this element before hydration (view-transition-name) */}
              <div className="fs-ecran" id="fs-ecran" data-ecran aria-hidden="true" suppressHydrationWarning>
                <svg viewBox="0 0 150 94" focusable="false" preserveAspectRatio="xMidYMid meet">
                  <defs><clipPath id="fs-cl"><rect x="6" y="12" width="138" height="62" /></clipPath></defs>
                  <rect className="tf" x="6" y="12" width="138" height="62" />
                  <rect className="an" x="3" y="9" width="6" height="6" /><rect className="an" x="141" y="9" width="6" height="6" />
                  <rect className="an" x="3" y="71" width="6" height="6" /><rect className="an" x="141" y="71" width="6" height="6" />
                  <path className="cote" d="M6 84h138M6 81v6M144 81v6M6 84h52M92 84h52" />
                  <path className="cote" d="M16 66V20M16 66h122" />
                  {MESURES.map((b) => <rect key={b.x} className={b.hot ? 'bx bx-h' : 'bx'} x={b.x} y={b.y} width="12" height={b.h} />)}
                  <path className="ln" d="M30 38l18-10 18 6 18-14 18 8 18-6" />
                  <circle className="an2" cx="48" cy="28" r="2.5" /><circle className="an2" cx="84" cy="20" r="2.5" />
                  <rect className="balai" id="fs-balai" x="6" y="12" width="14" height="62" clipPath="url(#fs-cl)" />
                </svg>
              </div>
            </div>
          </div>
          <div className="fs-s1-txt">
            <div className="fs-s1-g">
              <p className="etiquette fs-k">{t('ouverture.kicker')}</p>
              <p className="fs-lede">{t('ouverture.lede')}</p>
            </div>
            <ul className="fs-puces">
              <li className="fs-puce fs-puce-statut"><i className="fs-led fs-led-arret" aria-hidden="true" />{t('ouverture.statut')}</li>
              <li className="fs-puce"><i className="fs-led" aria-hidden="true" />{t('ouverture.code')}</li>
              <li className="fs-ill">{t('ouverture.illustration')}</li>
            </ul>
          </div>
        </div>
        <p className="fs-cue" aria-hidden="true"><span>{t('ouverture.defiler')}</span><i /></p>
      </div>
    </section>
  );
}
