import { getTranslations } from 'next-intl/server';

type Ligne = { nom: string; detail: string };

/** Scene 4: what was delivered. The four parts of the extension, and the sheet of what the bridge checks (no screenshot: internal tool). */
export default async function Livre() {
  const t = await getTranslations('projet-attio');
  const liste = t.raw('livre.liste') as string[];
  const lignes = t.raw('livre.feuille.lignes') as Ligne[];
  return (
    <section id="livre" className="ab-s4 m-grain" data-scene data-theme="papier" aria-labelledby="ab-h4">
      <div className="ab-s4-in">
        <div>
          <h2 className="ab-t4" id="ab-h4">{t('livre.titre')}</h2>
          <ul className="ab-liste" id="ab-liste">
            {liste.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </div>
        <div className="ab-brs">
          <h3 className="ab-brs-h">{t('livre.feuille.titre')}</h3>
          <dl className="ab-brs-l" id="ab-brs-l">
            {lignes.map((l) => <div key={l.nom}><dt>{l.nom}</dt><dd>{l.detail}</dd></div>)}
          </dl>
        </div>
      </div>
    </section>
  );
}
