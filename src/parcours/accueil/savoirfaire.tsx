import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Mots } from './mots';

// "Savoir-faire": the five transversal know-hows, drawn as five tools on a workbench in the same dark room as the needs.
// Pinned on desktop (the ceiling light follows the lit tool, the strip below lists the technologies); a plain list elsewhere.
// Animation: effets/savoirfaire.ts writes --e (room), --l (lit amount, per tool), --lx (lamp), --fill (counter) and the .on class.

/** The five tool drawings (viewBox 120x110). Classes .tr (line), .ac (accent line) and the animated parts are styled in style.css. */
const OUTILS: ReactNode[] = [
  <>
    <ellipse cx="55" cy="100" rx="40" ry="4" fill="rgba(0,0,0,.4)" />
    <rect className="tr" x="22" y="42" width="58" height="52" rx="12" />
    <circle className="tr" cx="51" cy="68" r="12" /><circle className="ac" cx="51" cy="68" r="3.5" />
    <path className="tr" d="M80 76 h6 v-12 h-6" />
    <g className="ruban"><path className="ac" d="M80 70 H112" /><path className="tr" d="M84 70 v5 M90 70 v7 M96 70 v5 M102 70 v7 M108 70 v5" /></g>
    <path className="crochet ac" d="M112 62 v16" />
  </>,
  <>
    <path className="arc ac" pathLength={100} d="M22 100 Q60 112 98 100" />
    <g className="jg"><path className="tr" d="M60 26 L41 98" /><path className="tr" d="M41 98 l-1 6" /></g>
    <g className="jd"><path className="tr" d="M60 26 L79 98" /><path className="ac" d="M79 98 l1 6" /></g>
    <circle className="tr" cx="60" cy="24" r="6" /><path className="tr" d="M60 18 V6" /><path className="tr" d="M54 6 h12" />
  </>,
  <>
    <circle className="halo" cx="60" cy="58" r="44" />
    <path className="tr flux" d="M6 46 H34 M6 58 H34 M6 70 H34 M86 46 H114 M86 58 H114 M86 70 H114" />
    <path className="tr" d="M42 24 v10 M54 24 v10 M66 24 v10 M78 24 v10 M42 82 v10 M54 82 v10 M66 82 v10 M78 82 v10" />
    <rect className="tr" x="34" y="34" width="52" height="48" rx="4" />
    <rect className="coeur" x="46" y="45" width="28" height="26" rx="2" />
    <rect className="ac" x="46" y="45" width="28" height="26" rx="2" />
    <g className="etin"><path className="ac" d="M100 10 v24 M88 22 h24" /><path className="ac" d="M92 14 l16 16 M108 14 l-16 16" /></g>
  </>,
  <>
    <g className="g">
      <path className="tr" d="M-2 90 Q 14 90 14 70 V68 H34" />
      <rect className="tr" x="34" y="56" width="22" height="24" rx="3" />
      <path className="ac" d="M56 62 h8 M56 74 h8" />
    </g>
    <g className="d">
      <path className="tr" d="M122 90 Q 106 90 106 70 V68 H86" />
      <rect className="tr" x="64" y="56" width="22" height="24" rx="3" />
      <circle className="led" cx="75" cy="48" r="3" /><circle className="tr ledb" cx="75" cy="48" r="3" />
    </g>
  </>,
  <>
    <ellipse cx="62" cy="100" rx="36" ry="4" fill="rgba(0,0,0,.4)" />
    <path className="anse tr" d="M46 56 V40 a16 16 0 0 1 32 0 V56" />
    <rect className="tr" x="34" y="56" width="56" height="42" rx="6" />
    <circle className="ac" cx="62" cy="73" r="5" /><path className="ac" d="M62 78 v8" />
    <g className="cle"><circle className="ac" cx="12" cy="84" r="7" /><path className="ac" d="M19 84 H34 M28 84 v5 M32 84 v4" /></g>
  </>,
];

type Etape = { court: string; titre: string; phrase: string; tech: string };

export default async function SavoirFaire() {
  const t = await getTranslations('accueil');
  const etapes = t.raw('savoirFaire.etapes') as Etape[];
  const titreSection = t.raw('ouverture.plafonnier.titre') as string[];
  const titreFlood = t.raw('savoirFaire.flood.titre') as string[];
  const legende = (
    <div className="sc-plaf-leg etiquette" aria-hidden="true">
      <span className="sc-pl-line"><i>A</i><b /><i>A</i></span>
      <span className="sc-pl-row">
        <span>{t('savoirFaire.flood.planche')}</span>
        <span>{t('savoirFaire.flood.compte')}</span>
        <span>{t('savoirFaire.flood.echelle')}</span>
      </span>
    </div>
  );
  return (
    <section id="savoir-faire" className="sf" data-theme="sombre" aria-labelledby="sf-titre">
      <div className="sf-piece" id="sf-piece">
        <div className="sf-tete">
          <h2 id="sf-titre">{t('savoirFaire.kicker')}<span className="sf-l">{t('savoirFaire.kickerSuite')}</span></h2>
          <p className="etiquette sf-cpt" aria-hidden="true"><b id="sf-i">01</b> / 05</p>
        </div>

        <p className="sf-gros t-geant" aria-hidden="true"><Mots mots={titreSection} /></p>

        <div className="sf-texte">
          <div className="sf-pile" id="sf-pile">
            {etapes.map((e, i) => (
              <article className={`sf-pas${i === 0 ? ' on' : ''}`} key={e.titre}>
                <h3>{e.titre}</h3>
                <p>{e.phrase}</p>
              </article>
            ))}
          </div>
          <div className="sf-chiffre" id="sf-chiffre" aria-hidden="true">01</div>
        </div>

        <div className="sf-scene" id="sf-scene">
          <div className="sf-rail" aria-hidden="true" />
          <div className="sf-cone" aria-hidden="true" />
          <div className="sf-lampe" aria-hidden="true">
            <svg viewBox="0 0 60 58"><line x1="30" y1="-6" x2="30" y2="10" stroke="rgba(238,240,238,.3)" strokeWidth="1" /><path d="M14 44 Q16 16 30 12 Q44 16 46 44 Z" fill="#1d2126" stroke="#8b929a" strokeWidth="1.3" /><ellipse cx="30" cy="44" rx="16" ry="3" fill="#ffd9a8" /><ellipse cx="30" cy="44" rx="24" ry="9" fill="rgba(255,200,130,.35)" /></svg>
          </div>
          <div className="sf-planche" aria-hidden="true" />
          <ol className="sf-banc" aria-label={t('savoirFaire.outils')}>
            {etapes.map((e, i) => (
              <li className="sf-outil" data-i={i} key={e.titre}>
                <svg className={`sf-o sf-t${i + 1}`} viewBox="0 0 120 110" aria-hidden="true">{OUTILS[i]}</svg>
                <div className="sf-plaque">
                  <span className="n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <strong>{e.court}</strong>
                  <span className="sf-phrase">{e.phrase}</span>
                  {e.tech && <span className="tech">{e.tech}</span>}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="sf-flood" id="sf-flood" data-theme="sombre" aria-hidden="true">
          <p className="sf-flood-t t-geant"><Mots mots={titreFlood} /></p>
          {legende}
        </div>
      </div>
    </section>
  );
}
