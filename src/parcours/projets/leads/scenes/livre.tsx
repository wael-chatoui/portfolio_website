import { getTranslations } from 'next-intl/server';

type Etape = { nom: string };

const SVG = { viewBox: '0 0 28 28', 'aria-hidden': true, focusable: 'false' } as const;
const ICONES = [
  <><path d="M14 4c-4.4 0-8 3.4-8 7.8 0 5.8 8 12.2 8 12.2s8-6.4 8-12.2C22 7.4 18.4 4 14 4z" /><circle cx="14" cy="11.5" r="2.8" /></>,
  <><path d="M5 20a9 9 0 0 1 18 0" /><path d="M14 20l5-7" /><circle cx="14" cy="20" r="1.4" /></>,
  <><ellipse cx="14" cy="7" rx="8" ry="3" /><path d="M6 7v14c0 1.7 3.6 3 8 3s8-1.3 8-3V7M6 14c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  <><path d="M6 8l2.5 2.5L12 6.5M6 17l2.5 2.5L12 15.5M16 8h6M16 17h6" /></>,
];

/** Scene 4: what was delivered. Numbered list, pipeline diagram (no screenshot: internal tool) and a worked score example. */
export default async function Livre() {
  const t = await getTranslations('projet-leads');
  const liste = t.raw('livre.liste') as string[];
  const etapes = t.raw('livre.etapes') as Etape[];
  return (
    <section id="livre" className="lg-s4 m-grain" data-scene data-theme="papier" aria-labelledby="lg-h4">
      <div className="lg-echelle" id="lg-echelle" aria-hidden="true">
        <span className="etiquette">{t('livre.echelle.debut')}</span>
        <i className="lg-echelle-r"><b /><b /><b /><b /><b /><b /><b /><b /><b /><b /><b /></i>
        <span className="etiquette">{t('livre.echelle.fin')}</span>
      </div>
      <i className="lg-quad" aria-hidden="true" />
      <div className="lg-s4-in">
        <div className="lg-s4-txt">
          <p className="etiquette lg-k4">{t('livre.kicker')}</p>
          <h2 className="lg-t4" id="lg-h4">{t('livre.titre')}</h2>
          <ol className="lg-liste" id="lg-liste">
            {liste.map((l, i) => (
              <li key={i}><span className="lg-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="lg-lt">{l}</span></li>
            ))}
          </ol>
        </div>
        <figure className="lg-plan" id="lg-plan">
          <div className="lg-plan-in">
            <svg className="lg-fil" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path id="lg-fil-p" d="M75 30H525" pathLength="1" /><path className="lg-fil-a" d="M185 24l8 6-8 6M335 24l8 6-8 6M485 24l8 6-8 6" pathLength="1" /></svg>
            <ol className="lg-etapes">
              {etapes.map((e, i) => (
                <li className="lg-et" style={{ '--k': i } as React.CSSProperties} key={i}>
                  <span className="lg-et-i"><svg {...SVG}>{ICONES[i]}</svg></span>
                  <span className="etiquette lg-et-n">{e.nom}</span>
                </li>
              ))}
            </ol>
            <i className="pj-coin c1" aria-hidden="true" /><i className="pj-coin c2" aria-hidden="true" /><i className="pj-coin c3" aria-hidden="true" /><i className="pj-coin c4" aria-hidden="true" />
          </div>
          <div className="lg-calc" id="lg-calc">
            <p className="etiquette lg-calc-t">{t('livre.calcul.titre')}</p>
            <p className="lg-calc-n">
              <span>{t('livre.calcul.exemple.note.avant')}<b>{t('livre.calcul.exemple.note.valeur')}</b></span><i>+</i>
              <span>log<sub>10</sub>{t('livre.calcul.exemple.avis.avant')}<b>{t('livre.calcul.exemple.avis.valeur')}</b></span><i>→</i>
              <b className="lg-calc-r">{t('livre.calcul.exemple.resultat')}</b>
            </p>
          </div>
          <figcaption className="etiquette lg-legende">{t('livre.legende')}</figcaption>
        </figure>
      </div>
    </section>
  );
}
