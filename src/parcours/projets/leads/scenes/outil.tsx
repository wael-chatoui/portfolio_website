import { getTranslations } from 'next-intl/server';

type Leg = { k: string; t: string; d: string };

/** Scene 3: the tool at work. Pinned captions (.lg-legs) while scrolling, vertical storyboard (.lg-story) and real table when flat. */
export default async function Outil() {
  const t = await getTranslations('projet-leads');
  const legs = t.raw('outil.legendes') as Leg[];
  const colonnes = t.raw('outil.tableauSr.colonnes') as string[];
  const lignes = t.raw('outil.tableauSr.lignes') as string[][];
  return (
    <section id="outil" className="pj-piste lg-s3" data-scene data-theme="sombre" aria-labelledby="lg-h3" aria-describedby="lg-desc3">
      <p className="sr-only" id="lg-desc3">{t('outil.description')}</p>
      <div className="pj-calque" data-illustration={t('outil.illustrationFlat')}>
        <div className="lg-s3-tete">
          <p className="lg-num lg-num3 t-chiffre" aria-hidden="true" data-besoin="1">{t('outil.numero')}</p>
          <h2 className="lg-h3" id="lg-h3"><span className="etiquette lg-k">{t('outil.etiquette')}</span><span className="sr-only">{t('outil.suiteSr')}</span></h2>
        </div>
        <div className="lg-legs" id="lg-legs">
          {legs.map((l, i) => (
            <article className="lg-leg" data-i={i} key={i}><p className="etiquette lg-leg-k">{l.k}</p><h3 className="lg-leg-t">{l.t}</h3><p className="lg-leg-d">{l.d}</p></article>
          ))}
        </div>
        <div className="lg-regle" id="lg-regle" aria-hidden="true"><i className="lg-regle-c" id="lg-regle-c" /></div>
      </div>
      <ol className="lg-story">
        {legs.map((l, i) => (
          <li className="lg-vig" key={i}>
            <canvas className="lg-mini" data-etat={i} aria-hidden="true" />
            <div className="lg-vig-t"><p className="etiquette lg-vig-k">{l.k}</p><h3 className="lg-leg-t">{l.t}</h3><p className="lg-leg-d">{l.d}</p></div>
          </li>
        ))}
      </ol>
      <div className="lg-tabsr">
        <table>
          <caption>{t('outil.tableauSr.legende')}</caption>
          <thead><tr>{colonnes.map((c) => <th scope="col" key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>{l.map((c, j) => (j === 1 ? <th scope="row" key={j}>{c}</th> : <td key={j}>{c}</td>))}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
