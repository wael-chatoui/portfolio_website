import { getTranslations } from 'next-intl/server';

/** What changed for the client, then how it was measured. */
type Gain = { texte: string; mesure: string };
export type Resultats = { gains: Gain[]; avis?: { texte: string; auteur: string } };

/**
 * Measured results of a client project, between « livré » and the ending (messages/<locale>/resultats.json, one entry per slug).
 * Nothing is rendered without an entry, and an entry is only written once the client has agreed: the agreement is kept in the studio, never here.
 */
export default async function ResultatsProjet({ slug }: { slug: string }) {
  const [t, commun] = await Promise.all([getTranslations('resultats'), getTranslations('parcours')]);
  if (!t.has(slug)) return null;
  const { gains, avis } = t.raw(slug) as Resultats;
  return (
    <section id="resultats" className="pj-res m-grain" data-theme="papier" aria-labelledby="pj-res-h">
      <div className="pj-res-in">
        <h2 className="pj-t4" id="pj-res-h">{commun('resultats.titre')}</h2>
        <div>
          <ul>{gains.map((gain) => <li key={gain.texte}><strong>{gain.texte}</strong><span>{gain.mesure}</span></li>)}</ul>
          {avis ? (
            <figure>
              <blockquote>{avis.texte}</blockquote>
              <figcaption>{avis.auteur}</figcaption>
            </figure>
          ) : null}
        </div>
      </div>
    </section>
  );
}
