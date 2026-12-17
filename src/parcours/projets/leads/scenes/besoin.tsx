import { getTranslations } from 'next-intl/server';

type Feuille = { source: string; colonnes: string[]; lignes: string[][] };
const STYLES = [
  { '--dx': '0px', '--dy': '0px', '--rot': '-5deg' },
  { '--dx': '0px', '--dy': '0px', '--rot': '3deg' },
  { '--dx': '0px', '--dy': '0px', '--rot': '-2deg' },
] as unknown as React.CSSProperties[];

/** Scene 2: the need, three scattered lists with different columns. */
export default async function Besoin() {
  const t = await getTranslations('projet-leads');
  const feuilles = t.raw('besoin.feuilles') as Feuille[];
  return (
    <section id="besoin" className="pj-piste lg-s2" data-scene data-theme="sombre" aria-labelledby="lg-h2">
      <div className="pj-calque">
        <p className="lg-num lg-num2 t-chiffre" aria-hidden="true" data-besoin="1">{t('besoin.numero')}</p>
        <div className="lg-s2-txt">
          <p className="etiquette lg-k">{t('besoin.kicker')}</p>
          <h2 className="lg-titre2" id="lg-h2">{t('besoin.titre')}</h2>
        </div>
        <div className="lg-feuilles" id="lg-feuilles" role="group" aria-label={t('besoin.feuillesLabel')}>
          {feuilles.map((f, i) => (
            <article className="lg-feuille" style={STYLES[i]} data-i={i} key={i}>
              <p className="lg-f-h etiquette"><span>{f.source}</span><i /></p>
              <table className="lg-f-t">
                <thead><tr>{f.colonnes.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>{f.lignes.map((l, j) => <tr key={j}>{l.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody>
              </table>
            </article>
          ))}
          <p className="lg-feuilles-l etiquette">{t('besoin.legende')}</p>
        </div>
      </div>
    </section>
  );
}
