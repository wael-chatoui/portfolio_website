import { getTranslations } from 'next-intl/server';

type Feuille = { source: string; colonnes: string[]; lignes: string[][] };

/** Scene 2: the need, three lists from three sources, each with its own columns. */
export default async function Besoin() {
  const t = await getTranslations('projet-leads');
  const feuilles = t.raw('besoin.feuilles') as Feuille[];
  return (
    <section id="besoin" className="pj-piste lg-s2" data-scene data-theme="sombre" aria-labelledby="lg-h2">
      <div className="pj-calque">
        <div>
          <h2 className="lg-titre2" id="lg-h2">{t('besoin.titre')}</h2>
          <p className="lg-phrase">{t('besoin.phrase')}</p>
        </div>
        <div className="lg-feuilles" role="group" aria-label={t('besoin.feuillesLabel')}>
          {feuilles.map((f) => (
            <table className="lg-feuille" key={f.source}>
              <caption>{f.source}</caption>
              <thead><tr>{f.colonnes.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
              <tbody>{f.lignes.map((l) => <tr key={l[0]}>{l.map((c, k) => <td key={f.colonnes[k]}>{c}</td>)}</tr>)}</tbody>
            </table>
          ))}
        </div>
        <p className="pj-mention">{t('tableau.illustration')}</p>
      </div>
    </section>
  );
}
