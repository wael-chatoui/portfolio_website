'use client';

import { useId, useState } from 'react';
import { parisDate } from '@/lib/studio-invoice-policy';
import { parseRates, ratePeriods, type Rate } from '@/lib/studio-project-data';
import { euroText, extraWork, perEuroText, pitchFor, pitchText, reliability, reliabilityText, type Pitch, type PitchVerdict, type ProjectValue } from '@/lib/studio-value';

const verdictTone: Record<PitchVerdict, string> = { gains: 'green', close: 'orange', market: 'orange', none: 'red' };
const verdictLabels: Record<PitchVerdict, string> = { gains: 'Défendable par tes gains', close: 'Défendable de peu', market: 'Défendable par le marché', none: 'Pas encore défendable' };
function verdictSentence(pitch: Pitch): string {
  const missing = `Il manque ${euroText(pitch.missingCents, true)} de gains mesurés par an pour le défendre par tes résultats.`;
  switch (pitch.verdict) {
    case 'gains': return `Au tarif visé, le client récupère encore ${perEuroText(pitch.target.perEuro)} pour 1 € payé.`;
    case 'close': return `Le client reste gagnant, mais de peu. ${missing}`;
    case 'market': return `${missing} En attendant, appuie-toi sur le prix du marché : tu restes ${euroText(pitch.marketGapCents!)} en dessous par jour.`;
    default: return pitch.marketGapCents === null ? `${missing} Ajoute aussi un prix du marché dans tes réglages.` : `${missing} Ce tarif n’est pas non plus en dessous du marché.`;
  }
}
/** « 40 € en dessous », from the distance to the market in cents. */
const gapText = (gap: number) => gap === 0 ? 'au même prix' : `${euroText(Math.abs(gap))} ${gap > 0 ? 'en dessous' : 'au-dessus'}`;

type Props = { value: ProjectValue; data: Record<string, string>; onChange: (key: string, value: string) => void };
export default function ProjectPitch({ value, data, onChange }: Props) {
  const id = useId();
  const [asked, setAsked] = useState({ amount: value.target?.amount || '', per: value.target?.per || 'jour' });
  const [copied, setCopied] = useState('');
  const pitch = pitchFor(value, asked);
  const marks = reliability(data.achievements, value.facts);
  const text = pitch ? pitchText(pitch, value, marks) : '';
  const market = value.settings.marketCents;
  const kept = value.target?.amount === asked.amount && value.target?.per === asked.per;
  function keep() {
    const others = (parseRates(data.rates) || []).filter(rate => rate.state !== 'visé');
    const target: Rate = { from: value.target?.from || parisDate(), ...asked, state: 'visé' };
    onChange('rates', JSON.stringify([...others, target]));
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied('Copié.'); } catch { setCopied('Copie impossible : sélectionne le texte à la main.'); }
  }
  return <section className="studio-gains-part studio-pitch" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Défendre un nouveau tarif</h3>
    <p>Tape le tarif que tu veux demander. Le studio le compare à tes gains mesurés et au prix du marché.</p>
    <div className="studio-form-grid">
      <label>Tarif visé, en euros<input inputMode="decimal" maxLength={12} value={asked.amount} placeholder="Ex. 300" onChange={event => { setAsked({ ...asked, amount: event.target.value }); setCopied(''); }}/></label>
      <label>Par<select value={asked.per} onChange={event => { setAsked({ ...asked, per: event.target.value }); setCopied(''); }}>{ratePeriods.map(per => <option key={per} value={per}>{per === 'an' ? 'an (forfait)' : per}</option>)}</select></label>
    </div>
    {pitch ? <>
      {!kept && <button type="button" className="studio-secondary" onClick={keep}>Garder comme tarif visé</button>}
      <div className="studio-pitch-verdict" role="status"><span className="studio-tag" data-value={verdictTone[pitch.verdict]}>{verdictLabels[pitch.verdict]}</span><p>{verdictSentence(pitch)}</p></div>
      <div className="studio-pitch-table"><table>
        <thead><tr><td/><th scope="col">Aujourd’hui</th><th scope="col">Visé</th></tr></thead>
        <tbody>
          <tr><th scope="row">Tarif</th><td>{pitch.current?.text || '—'}</td><td>{pitch.target.text}</td></tr>
          <tr><th scope="row">Coût par an pour le client</th><td>{pitch.current ? euroText(pitch.current.yearCents, true) : '—'}</td><td>{euroText(pitch.target.yearCents, true)}</td></tr>
          <tr><th scope="row">Récupéré pour 1 € payé</th><td>{pitch.current ? perEuroText(pitch.current.perEuro) : '—'}</td><td>{perEuroText(pitch.target.perEuro)}</td></tr>
          {market !== null && <tr><th scope="row">Face au marché, par jour</th><td>{pitch.current ? gapText(market - pitch.current.dayCents) : '—'}</td><td>{gapText(market - pitch.target.dayCents)}</td></tr>}
        </tbody>
      </table></div>
      {value.potentialCents > 0 && <p>Tes pistes estimées, {euroText(value.potentialCents, true)} par an, ne sont pas citées : mesure-les d’abord.</p>}
      {!reliabilityText(marks) && <p>Pour citer ta fiabilité, note les délais et les pannes dans l’onglet Réalisations.</p>}
      {!extraWork(value.facts).items.length && <p>Pour citer ce que tu fais en plus (déplacements, service client), note-le « hors mission » dans l’onglet Valeur.</p>}
      <label className="studio-pitch-text">Ce que tu peux montrer au client<textarea readOnly rows={Math.min(14, text.split('\n').length + 2)} value={text}/></label>
      <div className="studio-pitch-copy"><button type="button" className="studio-secondary" onClick={() => void copy()}>Copier</button><span role="status">{copied}</span></div>
    </> : <p>{asked.amount.trim() ? 'Saisis un montant, par exemple 300 ou 312,50.' : 'Le résultat s’affiche dès que tu tapes un montant.'}</p>}
  </section>;
}
