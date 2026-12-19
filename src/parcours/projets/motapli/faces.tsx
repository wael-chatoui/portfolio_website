import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import Logo, { Coche } from './logo';

// The mock-ups of scenes 3 and 4 and their two frames (laptop, phone). Pure markup: the scroll writes --t (0 to 1) on the step, the CSS does the rest.

const CADENAS = (
  <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
);

/** The app bar of the drawn screens: the mark and the name. */
async function Appli() {
  const t = await getTranslations('projet-motapli');
  return <p className="mp-app"><Logo className="mp-app-logo" />{t('ouverture.titre')}</p>;
}

/** Laptop frame. On a phone it becomes a plain window. */
export function Ordinateur({ children }: { children: ReactNode }) {
  return <div className="mp-pc"><div className="mp-pc-ecran"><Appli />{children}</div></div>;
}

/** Phone frame. `capture`: it holds a real screen of the product, shown as it is, without the drawn app bar. */
export function Telephone({ children, capture }: { children: ReactNode; capture?: boolean }) {
  return <div className="mp-tel">{capture ? null : <Appli />}{children}</div>;
}

/** Scene 3, step 1: the lesson being pasted. */
export async function Colle() {
  const t = await getTranslations('projet-motapli');
  const c = 'outil.colle';
  const onglets = t.raw(`${c}.onglets`) as string[];
  const lignes = t.raw(`${c}.lignes`) as string[][];
  return (
    <div className="mp-ec mp-colle">
      <p className="mp-ec-t">{t(`${c}.titre`)}</p>
      <ul className="mp-onglets">{onglets.map((o) => <li key={o}>{o}</li>)}</ul>
      <ol className="mp-lignes">
        {lignes.map((l, i) => (
          <li key={i} style={{ ['--i' as string]: i }}>
            <b>{l[0]}</b> {l[1]}{l[2] ? <><mark>{l[2]}</mark>{l[3]}</> : null}
          </li>
        ))}
      </ol>
      <p className="mp-prive">{CADENAS}{t(`${c}.prive`)}</p>
    </div>
  );
}

/** Scene 3, step 2: the draft the AI prepares. */
export async function Brouillon() {
  const t = await getTranslations('projet-motapli');
  const b = 'outil.brouillon';
  const liste = t.raw(`${b}.liste`) as string[][];
  const types = t.raw(`${b}.types`) as string[];
  return (
    <div className="mp-ec mp-brouillon">
      <div className="mp-b-tete">
        <div>
          <p className="mp-ec-t">{t(`${b}.titre`)}</p>
          <p className="mp-b-sous">{t(`${b}.sous`)}</p>
        </div>
        <span className="mp-tampon">{t(`${b}.etat`)}</span>
      </div>
      <div className="mp-b-corr">
        <p className="mp-b-h">{t(`${b}.corrige`)}</p>
        <p className="mp-b-avant"><s>{t(`${b}.avant`)}</s></p>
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

/** Scene 3, step 3: review, publish, the student is told. */
export async function Relit() {
  const t = await getTranslations('projet-motapli');
  const r = 'outil.relit';
  const points = t.raw(`${r}.points`) as string[];
  return (
    <div className="mp-ec mp-relit">
      <p className="mp-ec-t">{t(`${r}.titre`)}</p>
      <ul className="mp-points">
        {points.map((p, i) => (
          <li key={p} style={{ ['--i' as string]: i }}>
            <span className="mp-point-n">{p}</span>
            <span className="mp-etat"><mark className="mp-etat-a">{t(`${r}.aRelire`)}</mark><span className="mp-etat-b"><Coche className="mp-coche-s" />{t(`${r}.relu`)}</span></span>
          </li>
        ))}
      </ul>
      <div className="mp-pub">
        <span className="mp-bouton-pub">{t(`${r}.publier`)}</span>
        <span className="mp-tampon mp-tampon-ok">{t(`${r}.publie`)}</span>
      </div>
      <p className="mp-mail">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
        {t(`${r}.mail`)}
      </p>
    </div>
  );
}

/** The five exercises of the daily session, ticked one after the other. */
async function Seance() {
  const t = await getTranslations('projet-motapli');
  return (
    <div className="mp-seance">
      <p className="mp-seance-t">{t('outil.joue.seance')}</p>
      <ol className="mp-pas">{Array.from({ length: 5 }, (_, i) => <li key={i} style={{ ['--i' as string]: i }}><Coche className="mp-coche-p" /></li>)}</ol>
    </div>
  );
}

/** Scene 3, step 4: one exercise of the session, on the student's phone. */
export async function Joue() {
  const t = await getTranslations('projet-motapli');
  const j = 'outil.joue';
  const choix = t.raw(`${j}.choix`) as string[];
  return (
    <div className="mp-ec mp-joue">
      <p className="mp-j-tete"><b>{t(`${j}.titre`)}</b> {t(`${j}.consigne`)}</p>
      <p className="mp-j-phrase">{t(`${j}.avant`)} <span className="mp-trou"><span>{choix[1]}</span></span> {t(`${j}.apres`)}</p>
      <ul className="mp-choix">
        {choix.map((c, i) => <li key={c} className={i === 1 ? 'mp-choisi' : undefined}>{c}</li>)}
      </ul>
      <p className="mp-bravo"><Coche className="mp-coche-s" /><span><b>{t(`${j}.bonne`)}</b> {t(`${j}.explication`)}</span></p>
      <Seance />
    </div>
  );
}

/** Scene 4: what the student finds: the daily session, the flashcards, the challenges, the streak. */
export async function Eleve() {
  const t = await getTranslations('projet-motapli');
  const lignes = t.raw('livre.eleve.lignes') as string[];
  return (
    <div className="mp-ec mp-eleve">
      <Seance />
      <ul className="mp-e-lignes">{lignes.map((x, i) => <li key={x} style={{ ['--i' as string]: i }}>{x}</li>)}</ul>
      <p className="mp-serie">{t('livre.eleve.serie')}</p>
    </div>
  );
}

/** Scene 4: the conversation with Mota. */
export async function Mota() {
  const t = await getTranslations('projet-motapli');
  return (
    <div className="mp-ec mp-mota">
      <p className="mp-ec-t">{t('livre.mota.nom')}</p>
      <p className="mp-bulle mp-bulle-e">{t('livre.mota.dit')}</p>
      <p className="mp-bulle mp-bulle-m">{t('livre.mota.repond')}</p>
      <p className="mp-mota-carte"><Coche className="mp-coche-s" /><span><b>{t('livre.mota.mot')}</b> {t('livre.mota.carte')}</span></p>
      <p className="mp-limite">{t('livre.mota.limite')}</p>
    </div>
  );
}

/** Scene 4: the teacher's space: the lesson goes from draft to published, the notes stay private. */
export async function Professeur() {
  const t = await getTranslations('projet-motapli');
  return (
    <div className="mp-ec mp-prof">
      <p className="mp-ec-t">{t('livre.prof.titre')}</p>
      <div className="mp-prof-l">
        <b>{t('livre.prof.lecon')}</b>
        <span className="mp-etats"><span className="mp-tampon mp-tampon-b">{t('livre.prof.brouillon')}</span><span className="mp-tampon mp-tampon-ok">{t('livre.prof.publie')}</span></span>
      </div>
      <p className="mp-prof-notes">{CADENAS}<span><b>{t('livre.prof.prive')}</b> {t('livre.prof.priveSous')}</span></p>
      <ul className="mp-prof-act"><li>{t('livre.prof.action')}</li><li>{t('livre.prof.retirer')}</li></ul>
    </div>
  );
}
