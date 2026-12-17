import { getTranslations } from 'next-intl/server';
import { Coche, Rature } from './logo';

// The four mock-ups of scene 3. Pure markup: the scroll writes --t (0 to 1) on the step, the CSS does the rest.

/** Step 1: the lesson being pasted. */
export async function Colle() {
  const t = await getTranslations('projet-motapli');
  const c = 'outil.colle';
  const onglets = t.raw(`${c}.onglets`) as string[];
  const lignes = t.raw(`${c}.lignes`) as string[][];
  return (
    <div className="mp-carte mp-colle">
      <p className="mp-carte-t">{t(`${c}.titre`)}</p>
      <ul className="mp-onglets">{onglets.map((o) => <li key={o}>{o}</li>)}</ul>
      <ol className="mp-lignes">
        {lignes.map((l, i) => (
          <li key={i} style={{ ['--i' as string]: i }}>
            <b>{l[0]}</b> {l[1]}{l[2] ? <><mark>{l[2]}</mark>{l[3]}</> : null}
          </li>
        ))}
      </ol>
      <p className="mp-prive">
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
        {t(`${c}.prive`)}
      </p>
    </div>
  );
}

/** Step 2: the draft the AI prepares. */
export async function Brouillon() {
  const t = await getTranslations('projet-motapli');
  const b = 'outil.brouillon';
  const liste = t.raw(`${b}.liste`) as string[][];
  const types = t.raw(`${b}.types`) as string[];
  return (
    <div className="mp-carte mp-brouillon">
      <div className="mp-b-tete">
        <div>
          <p className="mp-carte-t mp-b-titre">{t(`${b}.titre`)}</p>
          <p className="mp-b-sous">{t(`${b}.sous`)}</p>
        </div>
        <span className="mp-tampon">{t(`${b}.etat`)}</span>
      </div>
      <div className="mp-b-corr">
        <p className="mp-b-h">{t(`${b}.corrige`)}</p>
        <p className="mp-b-avant"><span className="mp-veux">{t(`${b}.avant`)}<Rature /></span></p>
        <p className="mp-b-apres">{t(`${b}.apres`)}</p>
        <p className="mp-b-pourquoi">{t(`${b}.pourquoi`)}</p>
      </div>
      <div className="mp-b-mots">
        <p className="mp-b-h">{t(`${b}.mots`)}</p>
        <ul>{liste.map((m, i) => <li key={i} style={{ ['--i' as string]: i }}><mark>{m[0]}</mark><span>{m[1]}</span></li>)}</ul>
      </div>
      <div className="mp-b-ex">
        <p className="mp-b-h">{t(`${b}.exercices`)}</p>
        <ul>{types.map((x, i) => <li key={x} style={{ ['--i' as string]: i }}>{x}</li>)}</ul>
      </div>
    </div>
  );
}

/** Step 3: review, publish, the student is told. */
export async function Relit() {
  const t = await getTranslations('projet-motapli');
  const r = 'outil.relit';
  const points = t.raw(`${r}.points`) as string[];
  return (
    <div className="mp-carte mp-relit">
      <p className="mp-carte-t">{t(`${r}.titre`)}</p>
      <ul className="mp-points">
        {points.map((p, i) => (
          <li key={p} style={{ ['--i' as string]: i }}>
            <span className="mp-point-n">{p}</span>
            <span className="mp-etat"><span className="mp-etat-a"><mark>{t(`${r}.aRelire`)}</mark></span><span className="mp-etat-b"><Coche className="mp-coche-s" />{t(`${r}.relu`)}</span></span>
          </li>
        ))}
      </ul>
      <div className="mp-pub">
        <span className="mp-bouton-pub"><span>{t(`${r}.publier`)}</span></span>
        <span className="mp-tampon mp-tampon-ok">{t(`${r}.publie`)}</span>
      </div>
      <p className="mp-mail">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
        {t(`${r}.mail`)}
      </p>
    </div>
  );
}

/** Step 4: the student's daily session. */
export async function Joue() {
  const t = await getTranslations('projet-motapli');
  const j = 'outil.joue';
  const choix = t.raw(`${j}.choix`) as string[];
  return (
    <div className="mp-carte mp-joue">
      <p className="mp-j-tete"><b>{t(`${j}.titre`)}</b> {t(`${j}.consigne`)}</p>
      <p className="mp-j-phrase">{t(`${j}.avant`)} <span className="mp-trou"><span>{choix[1]}</span></span> {t(`${j}.apres`)}</p>
      <ul className="mp-choix">
        {choix.map((c, i) => <li key={c} className={i === 1 ? 'mp-choisi' : undefined}>{c}</li>)}
      </ul>
      <p className="mp-bravo"><Coche className="mp-coche-s" /><span><b>{t(`${j}.bonne`)}</b> {t(`${j}.explication`)}</span></p>
      <div className="mp-seance">
        <p className="mp-seance-t etiquette">{t(`${j}.seance`)}</p>
        <div className="mp-seance-l">
          <ol className="mp-pas">{Array.from({ length: 5 }, (_, i) => <li key={i} style={{ ['--i' as string]: i }}><Coche className="mp-coche-p" /></li>)}</ol>
          <p className="mp-q"><b className="mp-q-n" /><span>{t(`${j}.sur`)}</span></p>
        </div>
        <p className="mp-serie"><span className="mp-serie-n"><i>6</i><i>7</i></span><span>{t(`${j}.serie`)}</span></p>
      </div>
    </div>
  );
}
