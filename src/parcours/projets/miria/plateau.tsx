import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { Avatar, IconeCarte, IconeCoche, IconeDoc, IconeMicro, Onde } from './icones';

const CHOISIS = [1, 3, 5]; // documents used for the answer, numbered 1 to 3 here and in the call

type Document = { type: string; nom: string };
export type Ligne = { nom: string; offre: string; statut: string[] };
type Props = {
  /** CSS variables of the first paint (see miria.css); main.ts rewrites them on the live stage as the page scrolls. */
  etat?: Record<string, number>;
  /** Frozen step of the flat mode: draws this panel only, with its texts complete. */
  seul?: 1 | 2 | 3;
};

/** The three screens of scene 3: the app where one writes then speaks to the expert, her library, and the subscriptions. */
export default async function Plateau({ etat = {}, seul }: Props) {
  const t = await getTranslations('projet-miria');
  const p = 'outil.plateau';
  const question = t(`${p}.question`), reponse = t(`${p}.reponse`), [leo, ines] = t.raw(`${p}.noms`) as string[];
  const documents = t.raw(`${p}.connaissances.items`) as Document[];
  const lignes = t.raw(`${p}.backoffice.lignes`) as Ligne[];
  const style = Object.fromEntries(Object.entries(etat).map(([k, v]) => [`--${k}`, v])) as CSSProperties;
  return (
    <div className="mi-st" style={style}>
      {!seul || seul === 1 ? (
        <div className="mi-p mi-p1">
          <div className="mi-ph"><Avatar /><strong>{ines}</strong><span className="mi-ongl"><i className="o-chat">{t(`${p}.onglets.chat`)}</i><i className="o-voix">{t(`${p}.onglets.voix`)}</i></span></div>
          <div className="mi-v mi-chat">
            <p className="mi-msg" data-k="q"><span className="g">{question}</span><span className="t">{seul ? question : ''}</span></p>
            <p className="mi-in">{t(`${p}.saisie`)}<span className="mi-mic"><IconeMicro /></span></p>
          </div>
          <div className="mi-v mi-appel">
            <p className="mi-duree">{t(`${p}.appel.titre`)}<time>{t(`${p}.appel.duree`)}</time></p>
            <Avatar />
            <Onde />
            <p className="mi-dit"><b>{leo}</b>{question}</p>
            <p className="mi-dit mi-dit-r" data-k="a"><b>{ines}</b><span className="g">{reponse}</span><span className="t">{seul ? reponse : ''}</span></p>
            <ul className="mi-srcs">{CHOISIS.map((d, i) => <li key={d} className={`s${i + 1}`}><b>{i + 1}</b>{documents[d].type}</li>)}</ul>
          </div>
        </div>
      ) : null}
      {!seul || seul === 2 ? (
        <div className="mi-p mi-p2">
          <div className="mi-ph"><IconeDoc /><strong>{t(`${p}.connaissances.titre`)}</strong></div>
          <ul className="mi-docs">
            {documents.map((d, i) => {
              const n = CHOISIS.indexOf(i) + 1;
              return <li key={d.nom} className={n ? `s${n}` : undefined}><span>{d.type}</span>{d.nom}{n ? <b>{n}</b> : null}</li>;
            })}
          </ul>
        </div>
      ) : null}
      {!seul || seul === 3 ? (
        <div className="mi-p mi-p3">
          <div className="mi-ph"><IconeCarte /><strong>{t(`${p}.backoffice.titre`)}</strong><span className="mi-ou">{t(`${p}.backoffice.lieu`)}</span></div>
          <div className="mi-tab">
            <p className="mi-tab-t">{(t.raw(`${p}.backoffice.colonnes`) as string[]).map((c) => <span key={c}>{c}</span>)}</p>
            {lignes.map(({ nom, offre, statut }, i) => (
              <p key={nom} className={i ? 'mi-l' : 'mi-l mi-l-new'}>
                <span>{nom}</span><span>{offre}</span>
                <span className="mi-stat">{statut.map((s, k) => <i key={s} className={`mi-pill ${i === lignes.length - 1 ? 'fin' : k < statut.length - 1 ? 'att' : 'act'}`}>{s}</i>)}</span>
              </p>
            ))}
          </div>
          <div className="mi-fiche">
            <p className="mi-fiche-t">{t(`${p}.backoffice.fiche.titre`)}</p>
            <ul>{(t.raw(`${p}.backoffice.fiche.evenements`) as string[]).map((e, i) => <li key={e} className={`e${i + 1}`}><IconeCoche />{e}</li>)}</ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
