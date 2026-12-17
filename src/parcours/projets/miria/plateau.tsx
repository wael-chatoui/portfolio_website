import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';

const BARRES = [0.3, 0.55, 0.8, 0.45, 0.9, 0.6, 0.35, 0.75, 1, 0.5, 0.7, 0.4, 0.85, 0.6, 0.3, 0.65, 0.95, 0.5, 0.4, 0.8, 0.55, 0.7, 0.35, 0.6, 0.45, 0.3];
const SELECTION = [1, 3, 5]; // knowledge cards used for the answer (classes s1, s2, s3)

export type EtatPlateau = {
  /** CSS variables at first paint (--a1... --f2); main.ts rewrites them on the live stage as the scroll moves. */
  vars: Record<string, number>;
  /** Frozen vignette of the flat mode: shows one panel (1, 2 or 3) and the whole texts. Omit for the live stage. */
  solo?: 1 | 2 | 3;
};

const MICRO = (
  <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <rect x="7" y="2.5" width="6" height="10" rx="3" fill="currentColor" />
    <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
const ICONE_DOC = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 1.5h6l3 3v10h-9z" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M9.5 1.5v3h3M5.5 8h5M5.5 10.5h5" fill="none" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);
const ICONE_CARTE = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <rect x="1.8" y="3.5" width="12.4" height="9" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M1.8 6.6h12.4M4 10h3" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

type Ligne = { initiale: string; nom: string; offre: string; statut: string[] };
const PILULES = ['att', 'act'] as const;

/**
 * The three-panel stage of scene 3 (application, knowledge, back office). Used once live (driven by main.ts) and five times
 * as frozen vignettes of the flat mode, which differ by their CSS variables, the highlighted panel and the typed texts.
 */
export default async function Plateau({ vars, solo }: EtatPlateau) {
  const t = await getTranslations('projet-miria');
  const p = 'outil.plateau';
  const fige = solo !== undefined;
  const elements = t.raw(`${p}.connaissances.items`) as { type: string; nom: string }[];
  const lignes = t.raw(`${p}.backoffice.lignes`) as Ligne[];
  const puces = t.raw(`${p}.puces`) as string[];
  const etiquettes = t.raw(`${p}.etiquettes`) as string[];
  const evenements = t.raw(`${p}.backoffice.fiche.evenements`) as string[];
  const question = t(`${p}.question`);
  const texte = t(`${p}.reponse.texte`);
  const style = Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v])) as CSSProperties;
  return (
    <div className="mi-st" data-solo={solo} style={style}>
      <span className="mi-etq mi-etq1">{etiquettes[0]}</span>
      <span className="mi-etq mi-etq2">{etiquettes[1]}</span>
      <span className="mi-etq mi-etq3">{etiquettes[2]}</span>
      <section className="mi-p mi-p1">
        <header className="mi-ph">
          <span className="mi-av"><b>{t(`${p}.expert.initiale`)}</b></span>
          <span className="mi-ph-t"><strong>{t(`${p}.expert.nom`)}</strong></span>
          <span className="mi-ph-r"><i className="mi-ph-ch">{t(`${p}.onglets.chat`)}</i><i className="mi-ph-vx">{t(`${p}.onglets.voix`)}</i></span>
        </header>
        <div className="mi-v mi-chat">
          <p className="mi-msg mi-msg-u" data-k="q"><span className="g">{question}</span><span className="t">{fige ? question : ''}</span></p>
          <div className="mi-in"><span className="mi-in-t">{t(`${p}.saisie`)}</span><i className="mi-mic">{MICRO}</i></div>
        </div>
        <div className="mi-v mi-call">
          <p className="mi-call-h"><i className="mi-rec" />{t(`${p}.appel.titre`)}<time data-k="tm">{t(`${p}.appel.duree`)}</time></p>
          <div className="mi-arche"><i className="mi-onde" /><i className="mi-onde o2" /><span className="mi-arche-i">{t(`${p}.expert.initiale`)}</span></div>
          <div className="mi-bars" data-k="bars">
            {BARRES.map((b, i) => <i key={i} style={{ '--b': b } as CSSProperties} />)}
          </div>
          <div className="mi-cap">
            <p className="mi-cap-q"><span className="mi-cap-k">{t(`${p}.questionVoix.auteur`)}</span><span>{question}</span></p>
            <p className="mi-cap-a" data-k="a"><span className="mi-cap-k">{t(`${p}.reponse.auteur`)}</span><span className="g">{texte}</span><span className="t">{fige ? texte : ''}</span></p>
          </div>
          <ul className="mi-chips">{puces.map((c, i) => <li key={i} className={`s${i + 1}`}><b>{i + 1}</b>{c}</li>)}</ul>
        </div>
      </section>
      <i className="mi-lien mi-lien1" />
      <section className="mi-p mi-p2">
        <header className="mi-ph"><span className="mi-ph-ico">{ICONE_DOC}</span><span className="mi-ph-t"><strong>{t(`${p}.connaissances.titre`)}</strong></span></header>
        <ul className="mi-ks">
          {elements.map((e, i) => {
            const k = SELECTION.indexOf(i);
            return (
              <li key={i} className={k >= 0 ? `mi-kc mi-k-s s${k + 1}` : 'mi-kc'}>
                <span className="mi-k-t">{e.type}</span><span className="mi-k-n">{e.nom}</span>
                {k >= 0 ? <b className="mi-k-b" aria-hidden="true">{k + 1}</b> : null}
              </li>
            );
          })}
        </ul>
      </section>
      <i className="mi-lien mi-lien2" />
      <section className="mi-p mi-p3">
        <header className="mi-ph"><span className="mi-ph-ico">{ICONE_CARTE}</span><span className="mi-ph-t"><strong>{t(`${p}.backoffice.titre`)}</strong></span></header>
        <div className="mi-tb">
          <p className="mi-tb-h">{(t.raw(`${p}.backoffice.colonnes`) as string[]).map((c, i) => <span key={i}>{c}</span>)}</p>
          {lignes.map((l, i) => {
            const ligne = (
              <p key={i} className={i === 0 ? 'mi-tb-r mi-tb-n' : 'mi-tb-r'}>
                <span><b className="mi-ini">{l.initiale}</b>{l.nom}</span>
                <span>{l.offre}</span>
                {i === 0 ? (
                  <span className="mi-st-w">{l.statut.map((s, k) => <em key={k} className={`mi-pill ${PILULES[k]}`}>{s}</em>)}</span>
                ) : (
                  <span><em className={`mi-pill ${i === lignes.length - 1 ? 'fin' : 'act on'}`}>{l.statut[0]}</em></span>
                )}
              </p>
            );
            return i === 0 ? <div key={i} className="mi-tb-new">{ligne}</div> : ligne;
          })}
        </div>
        <div className="mi-fiche">
          <p className="mi-fiche-h">{t(`${p}.backoffice.fiche.titre`)}</p>
          <ol className="mi-ev">{evenements.map((e, i) => <li key={i} className={`e${i + 1}`}><i />{e}</li>)}</ol>
        </div>
      </section>
    </div>
  );
}
