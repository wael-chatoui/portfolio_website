export type FicheTextes = {
  boite: string; marque: string; modele: string; detail: string;
  prix: { nom: string; montant: string }[];
  caution: { nom: string; montant: string };
};
export type BulleTextes = { de: string; message: string; bouton: string };

/** Price card of the chosen vehicle, in two blocks: the vehicle, then its prices. `id`: the pinned card, shown by main.ts. */
export function Fiche({ f, id }: { f: FicheTextes; id?: string }) {
  return (
    <div className="nk-fiche" id={id}>
      <div className="nk-f-haut">
        <p className="nk-f-tete"><span>{f.marque}</span><span className="nk-f-boite">{f.boite}</span></p>
        <p className="nk-f-nom">{f.modele}</p>
        <p className="nk-f-detail">{f.detail}</p>
      </div>
      <div className="nk-f-bas">
        <div className="nk-f-prix">
          {f.prix.map((p) => <p key={p.nom}><small>{p.nom}</small><b>{p.montant}</b></p>)}
        </div>
        <p className="nk-f-ligne"><span>{f.caution.nom}</span><b>{f.caution.montant}</b></p>
      </div>
    </div>
  );
}

/** WhatsApp message prepared by the site. `id`: the pinned one, shown by main.ts. */
export function Bulle({ b, id }: { b: BulleTextes; id?: string }) {
  return (
    <div className="nk-bulle" id={id}>
      <p className="nk-b-de">{b.de}</p>
      <p className="nk-b-msg">{b.message}</p>
      <p className="nk-b-btn">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="currentColor" /></svg>{b.bouton}
      </p>
    </div>
  );
}
