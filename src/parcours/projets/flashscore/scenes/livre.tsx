import { getTranslations } from 'next-intl/server';
import { vars } from './commun';

/** Pictograms of the five stations of the chain (same order as livre.etapes). */
const ICONES = [
  <><rect x="3" y="5" width="22" height="18" rx="2" /><path d="M3 10h22M7 7.5h.01M10.5 7.5h.01" /></>,
  <><rect x="4" y="6" width="20" height="18" rx="2" /><path d="M4 11h20M9 4v4M19 4v4M9 16h4M9 20h8" /></>,
  <><circle cx="9" cy="14" r="4.5" /><circle cx="19" cy="14" r="4.5" /><path d="M13.5 14h1" /></>,
  <><path d="M5 23V5M5 23h19" /><rect x="9" y="14" width="3.5" height="9" /><rect x="15" y="9" width="3.5" height="14" /><rect x="21" y="12" width="3" height="11" /></>,
  <><rect x="4" y="4" width="20" height="20" rx="1.5" /><path d="M4 10h20M4 16h20M11 4v20" /></>,
];

/** Scene 4: what was delivered. Status and the five stations of the chain. */
export default async function Livre() {
  const t = await getTranslations('projet-flashscore');
  const etapes = t.raw('livre.etapes') as { t: string; d: string }[];
  return (
    <section id="livre" className="fs-s4 m-grain" data-scene data-theme="papier" aria-labelledby="fs-h4">
      <div className="fs-formule" aria-hidden="true"><span className="fs-fx-c">fx</span><span className="etiquette">{t('livre.formule')}</span><span className="fs-formule-b" id="fs-formule-b" /></div>
      <i className="fs-quad" aria-hidden="true" />
      <div className="fs-s4-in">
        <div className="fs-s4-tete">
          <div>
            <p className="etiquette fs-k4">{t('livre.kicker')}</p>
            <h2 className="fs-t4" id="fs-h4">{t('livre.titre')}</h2>
          </div>
          <div className="fs-bloc fs-bloc-statut" id="fs-statut">
            <h3 className="etiquette"><i className="fs-led fs-led-arret" aria-hidden="true" />{t('livre.statut.titre')}</h3>
            <p><strong>{t('livre.statut.gras')}</strong> {t('livre.statut.texte')}</p>
          </div>
        </div>
        <ol className="fs-chaine" id="fs-chaine">
          {etapes.map((e, k) => (
            <li className="fs-st" style={vars({ '--k': k })} key={k}>
              <span className="fs-st-n" aria-hidden="true">{`0${k + 1}`}</span>
              <span className="fs-st-i"><svg viewBox="0 0 28 28" aria-hidden="true" focusable="false">{ICONES[k]}</svg></span>
              <h3>{e.t}</h3>
              <p>{e.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
