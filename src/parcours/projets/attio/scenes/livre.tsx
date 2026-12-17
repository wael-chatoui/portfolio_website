import { getTranslations } from 'next-intl/server';

type LigneFeuille = { code: string; sens: string; detail: string };

/** Scene 4: what was delivered. A numbered parts list and a wiring sheet of the bridge, reconstructed. */
export default async function Livre() {
  const t = await getTranslations('projet-attio');
  const liste = t.raw('livre.liste') as string[];
  const lignes = t.raw('livre.feuille.lignes') as LigneFeuille[];
  return (
    <section id="livre" className="ab-s4 m-grain" data-scene data-theme="papier" aria-labelledby="ab-h4">
      <div className="ab-coupe" id="ab-coupe" aria-hidden="true"><i className="ab-coupe-b" /><span className="etiquette">{t('livre.coupe.nom')}</span><span className="etiquette">{t('livre.coupe.reperes')}</span></div>
      <i className="ab-quad" aria-hidden="true" />
      <div className="ab-s4-in">
        <div className="ab-s4-txt">
          <p className="etiquette ab-k4">{t('livre.kicker')}</p>
          <h2 className="ab-t4" id="ab-h4">{t('livre.titre')}</h2>
          <ol className="ab-liste" id="ab-liste">
            {liste.map((l, i) => (
              <li key={i}><span className="ab-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="ab-lt">{l}</span></li>
            ))}
          </ol>
        </div>
        <figure className="ab-brs" id="ab-brs">
          <div className="ab-brs-h"><span className="etiquette">{t('livre.feuille.titre')}</span></div>
          <ol className="ab-brs-l" id="ab-brs-l">
            {lignes.map((l, i) => (
              <li key={i} className={i === 4 ? 'ab-br ab-br-at' : 'ab-br'}><span className="ab-pn" aria-hidden="true">P{i + 1}</span><code>{l.code}</code><span className="ab-de">{l.sens}</span><span className="ab-d">{l.detail}</span></li>
            ))}
          </ol>
          <i className="pj-coin c1" aria-hidden="true" /><i className="pj-coin c2" aria-hidden="true" /><i className="pj-coin c3" aria-hidden="true" /><i className="pj-coin c4" aria-hidden="true" />
          <figcaption className="etiquette ab-legende">{t('livre.feuille.legende')}</figcaption>
        </figure>
      </div>
    </section>
  );
}
