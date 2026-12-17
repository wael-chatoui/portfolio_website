import Image from 'next/image';
import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import './ecrans.css';

// The two tools shown on the room's screen (needs 01 and 04): small interfaces with fictional data, the same as in their presentations.
// Rendered in their final state. When the room is pinned, effets/ecrans.ts rewinds them and plays the action once.

const retard = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

/** Points of the city map, in units of plan.svg (1000 x 625). The first four are the four rows of the board, with their score. */
const NOTES = [[292, 342, 72], [203, 168, 70], [402, 138, 70], [377, 497, 70]];
const AUTRES = [[212, 58], [300, 62], [26, 262], [192, 273], [330, 214], [437, 216], [44, 452], [214, 432], [430, 392], [322, 588], [448, 566]];
/** Order in which the four scored points light up: the one that gets contacted comes last. */
const ORDRE = [3, 0, 1, 2];

/** « Illustration · données fictives »: the first word goes away on the smallest phones (ecrans.css). */
function Mention({ texte }: { texte: string }) {
  const [debut, fin] = texte.split(' · ');
  return <p className="ec-mention"><span>{debut} · </span>{fin}</p>;
}

/** Need 01, Lead Generation CRM: the companies light up on the map, the first one moves from « Nouveau » to « Contacté ». */
async function Suivi() {
  const t = await getTranslations('projet-leads');
  const colonnes = t.raw('tableau.colonnes') as string[];
  const fiches = t.raw('tableau.fiches') as { nom: string }[];
  return (
    <div className="ec ec-01">
      <div className="ec-plan">
        <Image className="ec-ville" src="/parcours/ecran/plan.svg" width={1000} height={625} alt="" />
        <svg viewBox="0 0 1000 625" preserveAspectRatio="xMidYMid slice" focusable="false">
          <defs>
            <radialGradient id="ec-lueur"><stop offset="0" stopColor="#ff80b2" stopOpacity=".55" /><stop offset="1" stopColor="#ff80b2" stopOpacity="0" /></radialGradient>
            <linearGradient id="ec-ombre"><stop offset=".2" stopColor="#050912" stopOpacity="0" /><stop offset=".47" stopColor="#050912" stopOpacity=".42" /></linearGradient>
          </defs>
          <path fill="url(#ec-ombre)" d="M0 0h1000v625H0z" />
          {AUTRES.map(([x, y], i) => (
            <g className="ec-pt" key={`${x}-${y}`} transform={`translate(${x} ${y})`} style={retard(350 + i * 45)}><circle className="anneau" r="12" /><circle className="coeur" r="5" /></g>
          ))}
          {NOTES.map(([x, y, note], i) => (
            <g className={`ec-pt haut${i ? '' : ' une'}`} key={`${x}-${y}`} transform={`translate(${x} ${y})`} style={retard(820 + ORDRE[i] * 110)}>
              <circle className="lueur" r="62" /><circle className="anneau" r="17" /><circle className="coeur" r="7.5" />
              <g transform="translate(0 -43)"><g className="ec-note"><path d="M-23-17h46v32h-18l-5 6-5-6h-18z" /><text y="8.5">{note}</text></g></g>
            </g>
          ))}
        </svg>
      </div>
      <div className="ec-suivi">
        <p className="ec-titre">{t('tableau.titre')}</p>
        <div className="ec-cols">{colonnes.map((c) => <span key={c}>{c}</span>)}</div>
        <ol className="ec-fiches">
          {fiches.map((f, i) => (
            <li className={`ec-fiche${i ? '' : ' une'}`} key={f.nom}>
              <b className="ec-score">{NOTES[i][2]}<small>/100</small></b>
              <span className="ec-nom">{f.nom}</span>
              <span className="ec-statut"><i className="avant">{t('tableau.nouveau')}</i>{i ? null : <i className="apres">{t('tableau.contacte')}</i>}</span>
            </li>
          ))}
        </ol>
      </div>
      <Mention texte={t('tableau.illustration')} />
      <div className="ec-vitre" />
    </div>
  );
}

/** Need 04, Attio Bridge: one click on the company's page, and its row slides into the CRM list. */
async function Pont() {
  const t = await getTranslations('projet-attio');
  const e = await getTranslations('accueil.besoins.04.ecran');
  const lignes = t.raw('outil.crm.lignes') as { nom: string; domaine: string }[];
  const entetes = t.raw('outil.crm.entetes') as string[];
  const nom = t('outil.navigateur.nom');
  const neuve = lignes.find((l) => l.nom === nom)!;
  const points = <><i /><i /><i /></>;
  return (
    <div className="ec ec-04">
      <div className="ec-fen ec-page">
        <div className="ec-barre">{points}<span>{t('outil.navigateur.url')}</span></div>
        <div className="ec-ban" />
        <div className="ec-id">
          <b className="ec-logo">{t('outil.navigateur.sigle')}</b>
          <div className="ec-id-t"><strong>{nom}</strong><span>{t('outil.navigateur.sousTitre')}</span><span className="site">{t('outil.navigateur.site')}</span></div>
        </div>
        <div className="ec-gris"><i /><i /><i /><i /></div>
        <div className="ec-ext">
          <span className="ec-ext-t"><i className="avant">{e('absente')}</i><i className="apres">{e('creee')}</i></span>
          <span className="ec-btn"><i className="avant">{e('ajouter')}</i><i className="apres"><svg viewBox="0 0 16 16" focusable="false"><path d="M3 8.5l3.4 3.4L13 5" /></svg>{e('ajoute')}</i></span>
        </div>
      </div>
      <div className="ec-fen ec-crm">
        <div className="ec-barre">{points}<span>{e('liste')}</span></div>
        <div className="ec-tete">{entetes.map((h) => <span key={h}>{h}</span>)}</div>
        <ol className="ec-lignes">
          {[neuve, ...lignes.filter((l) => l !== neuve)].map((l, i) => (
            <li className={`ec-ligne${i ? '' : ' neuve'}`} key={l.domaine}><b>{l.nom}</b><span>{l.domaine}</span></li>
          ))}
        </ol>
      </div>
      <svg className="ec-curseur" viewBox="0 0 24 32" focusable="false"><path d="M3 2v22.5l5.6-5.1 3.7 8.8 4.2-1.8-3.7-8.6h7.9z" /></svg>
      <Mention texte={t('outil.illustrationLongue')} />
      <div className="ec-vitre" />
    </div>
  );
}

export default async function EcranOutil({ cle }: { cle: '01' | '04' }) {
  const t = await getTranslations('accueil');
  return (
    <div className="sc-b-fig sc-b-fig-ec" role="img" aria-label={t(`besoins.${cle}.ecran.description`)}>
      {cle === '01' ? <Suivi /> : <Pont />}
    </div>
  );
}
