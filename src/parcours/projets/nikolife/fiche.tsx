import type { CSSProperties } from 'react';

export type FicheTextes = {
  boite: string; marque: string; modele: string; detail: string;
  prix: { nom: string; montant: string }[];
  caution: { nom: string; montant: string };
};
export type BulleTextes = { de: string; message: string; bouton: string };

const k = (n: number) => ({ '--k': n }) as CSSProperties;

/** Price card of the vehicle. `live`: the pinned card (id, staggered --k), otherwise the static one of the flat story. */
export function Fiche({ f, live }: { f: FicheTextes; live?: boolean }) {
  return (
    <div className={live ? 'nk-fiche' : 'nk-fiche nk-fiche-st'} id={live ? 'nk-fiche' : undefined}>
      <p className="nk-f-tete"><span className="nk-f-bad">{f.boite}</span><span className="nk-f-marque">{f.marque}</span></p>
      <p className="nk-f-nom">{f.modele} <span>{f.detail}</span></p>
      <div className="nk-f-prix">
        {f.prix.map((p, i) => (
          <p key={i} className={i === 2 ? 'nk-px nk-px-ok' : 'nk-px'} style={live ? k(i) : undefined}><small>{p.nom}</small><b>{p.montant}</b></p>
        ))}
      </div>
      <p className="nk-f-ligne" style={live ? k(3) : undefined}><span>{f.caution.nom}</span><b>{f.caution.montant}</b></p>
    </div>
  );
}

/** Prepared WhatsApp message. `live`: the pinned bubble, typed by main.ts (spans .g and #nk-b-t). */
export function Bulle({ b, live }: { b: BulleTextes; live?: boolean }) {
  return (
    <div className={live ? 'nk-bulle' : 'nk-bulle nk-bulle-st'} id={live ? 'nk-bulle' : undefined}>
      <p className="nk-b-de etiquette"><i />{b.de}</p>
      <p className="nk-b-msg">
        {live ? <><span className="g">{b.message}</span><span className="t" id="nk-b-t">{b.message}</span></> : b.message}
      </p>
      <p className="nk-b-btn" id={live ? 'nk-b-btn' : undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="currentColor" /></svg>{b.bouton}
      </p>
    </div>
  );
}
