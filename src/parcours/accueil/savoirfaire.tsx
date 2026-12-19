import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Mots } from './mots';

// "Savoir-faire": the five transversal know-hows, drawn as five tools on a workbench in the same dark room as the needs.
// Pinned on desktop (the ceiling light follows the lit tool, the strip below lists the technologies); a plain list elsewhere.
// Animation: effets/savoirfaire.ts writes --e (room), --l (lit amount, per tool), --lx (lamp), --fill (giant digit) and the .on class.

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
  // the microphone of Screen AI Copilot: you ask out loud
  <>
    <ellipse cx="60" cy="101" rx="30" ry="4" fill="rgba(0,0,0,.4)" />
    <path className="onde ac" d="M29 20 a27 27 0 0 0 0 34 M91 20 a27 27 0 0 1 0 34" />
    <path className="onde loin ac" d="M17 11 a42 42 0 0 0 0 52 M103 11 a42 42 0 0 1 0 52" />
    <rect className="tr" x="45" y="7" width="30" height="50" rx="15" />
    <path className="tr" d="M52 20 h16 M52 28 h16 M52 36 h16" />
    <circle className="voyant" cx="60" cy="47" r="3" />
    <path className="tr" d="M36 42 a24 24 0 0 0 48 0 M60 66 v30 M42 98 h36" />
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
  // Notifai on a client's phone: the message, then the answer
  <>
    <ellipse cx="60" cy="103" rx="27" ry="4" fill="rgba(0,0,0,.4)" />
    <rect className="tr" x="34" y="5" width="52" height="96" rx="10" />
    <path className="tr" d="M54 13 h12 M53 93 h14" />
    <path className="b1 tr" d="M47 26 h22 a4 4 0 0 1 4 4 v8 a4 4 0 0 1 -4 4 h-18 l-8 6 v-18 a4 4 0 0 1 4 -4 z" />
    <g className="b2"><path className="ac" d="M73 56 h-22 a4 4 0 0 0 -4 4 v8 a4 4 0 0 0 4 4 h18 l8 6 v-18 a4 4 0 0 0 -4 -4 z" /><path className="ac" d="M56 64 l4 4 l7.5 -7.5" /></g>
  </>,
];

type Etape = { court: string; titre: string; phrase: string; tech: string };

export default async function SavoirFaire() {
  const t = await getTranslations('accueil');
  const etapes = t.raw('savoirFaire.etapes') as Etape[];
  const titreSection = t.raw('ouverture.plafonnier.titre') as string[];
  const titreSuite = t.raw('realisations.titre') as string[];
  return (
    <section id="savoir-faire" className="sf" data-theme="sombre" aria-labelledby="sf-titre">
      <div className="sf-piece" id="sf-piece">
        <h2 className="sf-gros t-geant" id="sf-titre"><Mots mots={titreSection} /></h2>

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
                  <strong>{e.court}</strong>
                  <span className="sf-phrase">{e.phrase}</span>
                  {e.tech && <span className="tech">{e.tech}</span>}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="sf-flood" id="sf-flood" data-theme="sombre" aria-hidden="true">
          <p className="sf-flood-t t-geant"><Mots mots={titreSuite} /></p>
        </div>
      </div>
    </section>
  );
}
