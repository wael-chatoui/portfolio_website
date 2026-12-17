import { getTranslations } from 'next-intl/server';

type Ligne = { nom: string; detail: string; valeur: string };

/** Scene 4: what was delivered. The four things the tool does, and one score worked out (no screenshot: internal tool). */
export default async function Livre() {
  const t = await getTranslations('projet-leads');
  const liste = t.raw('livre.liste') as string[];
  const lignes = t.raw('livre.calcul.lignes') as Ligne[];
  return (
    <section id="livre" className="lg-s4 m-grain" data-scene data-theme="papier" aria-labelledby="lg-h4">
      <div className="lg-s4-in">
        <div>
          <h2 className="lg-t4" id="lg-h4">{t('livre.titre')}</h2>
          <ul className="lg-liste" id="lg-liste">
            {liste.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>
        <div className="lg-calc">
          <h3 className="lg-calc-h">{t('livre.calcul.titre')}</h3>
          <dl className="lg-calc-l" id="lg-calc-l">
            {lignes.map((l) => <div key={l.nom}><dt>{l.nom}<span>{l.detail}</span></dt><dd>{l.valeur}</dd></div>)}
            <div className="lg-calc-r"><dt>{t('livre.calcul.total')}</dt><dd>{t('livre.calcul.resultat')}</dd></div>
          </dl>
          <p className="pj-mention">{t('tableau.illustration')}</p>
        </div>
      </div>
    </section>
  );
}
