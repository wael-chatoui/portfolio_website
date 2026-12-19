import { getTranslations } from 'next-intl/server';

type Legende = { t: string; d: string };
type Fiche = { nom: string; details: string };

/** Scores of the four rows, given by the formula written in main.ts (rating x 12 + log10(reviews + 1) x 4). */
const SCORES = [72, 70, 70, 70];
/** The row that goes from « Nouveau » to « Contacté »: the best score, as on the opening screen. */
const CONTACT = 0;

/** The tracking board. `contacte`: its state when it does not move (flat mode); without it, main.ts fills the rows. */
async function Tableau({ id, contacte }: { id?: string; contacte?: boolean }) {
  const t = await getTranslations('projet-leads');
  const colonnes = t.raw('tableau.colonnes') as string[];
  const fiches = t.raw('tableau.fiches') as Fiche[];
  return (
    <div className={`lg-suivi${contacte ? ' est-contacte' : ''}`} id={id} aria-hidden="true">
      <p className="lg-suivi-t">{t('tableau.titre')}<span className="lg-suivi-m">{t('tableau.illustration')}</span></p>
      <div className="lg-suivi-c">{colonnes.map((c) => <span key={c}>{c}</span>)}</div>
      <ol className="lg-lignes">
        {fiches.map((f, i) => (
          <li className="lg-slot" key={f.nom}>
            <div className="lg-fiche" data-contact={i === CONTACT || undefined}>
              <span className="lg-sc">{SCORES[i]}</span>
              <span className="lg-fn"><strong>{f.nom}</strong><small>{f.details}</small></span>
              <span className="lg-st"><b className="lg-st-n">{t('tableau.nouveau')}</b><b className="lg-st-c">{t('tableau.contacte')}</b></span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Scene 3: the tool at work, in six steps. Pinned: the city, the board and one caption at a time (.lg-legs).
 * Flat: the six steps one after the other (.lg-story), four small maps then the board. The real table is always there for screen readers.
 */
export default async function Outil() {
  const t = await getTranslations('projet-leads');
  const legendes = t.raw('outil.legendes') as Legende[];
  const colonnes = t.raw('tableau.colonnes') as string[];
  const fiches = t.raw('tableau.fiches') as Fiche[];
  const texte = (l: Legende) => <><h3 className="lg-leg-t">{l.t}</h3><p className="lg-leg-d">{l.d}</p></>;
  return (
    <section id="outil" className="pj-piste lg-s3" data-scene data-theme="sombre" aria-labelledby="lg-h3" aria-describedby="lg-desc3">
      <p className="sr-only" id="lg-desc3">{t('outil.description')}</p>
      <div className="pj-calque">
        <h2 className="lg-h3" id="lg-h3">{t('outil.titre')}</h2>
        <Tableau id="lg-suivi" />
        <div className="lg-legs" id="lg-legs">
          {legendes.map((l) => <article className="lg-leg" key={l.t}>{texte(l)}</article>)}
        </div>
        <p className="pj-mention lg-ill3">{t('tableau.illustration')}</p>
      </div>
      <ol className="lg-story">
        {legendes.map((l, i) => (
          <li key={l.t}>
            {i < 4 ? <canvas className="lg-mini" data-etape={i} aria-hidden="true" /> : <Tableau contacte={i === 5} />}
            {texte(l)}
          </li>
        ))}
      </ol>
      <div className="sr-only">
        <table>
          <caption>{t('tableau.titre')}</caption>
          <thead><tr>{colonnes.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {fiches.map((f, i) => (
              <tr key={f.nom}><td>{SCORES[i]}</td><th scope="row">{f.nom}</th><td>{t(i === CONTACT ? 'tableau.contacte' : 'tableau.nouveau')}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
