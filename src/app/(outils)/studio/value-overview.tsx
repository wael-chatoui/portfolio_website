'use client';

import { useState, type FormEvent } from 'react';
import type { BillingProfile } from '@/lib/studio-profile';
import { euroText, perEuroText, valueNumbers, valueSettingsProblem, type ProjectValue, type ValueNumber } from '@/lib/studio-value';
import { StatusTag, valueSentence } from './project-value';

export type TrackedProject = { id: string; name: string; value: ProjectValue };

/** Shown at the top of the overview, the most serious first: only the missions where the owner costs too much for what is measured. */
export function ValueAlerts({ projects, onOpen }: { projects: TrackedProject[]; onOpen: (id: string) => void }) {
  return <>{(['red', 'orange'] as const).flatMap(status => projects.filter(({ value }) => value.status === status)).map(({ id, name, value }) =>
    <div className="studio-notice studio-value-alert" data-value={value.status} key={id}><strong>{name}</strong> : {valueSentence(value)} <button type="button" onClick={() => onOpen(id)}>Voir</button></div>)}</>;
}

const severity = ['red', 'orange', 'open', 'noRate', 'green'];
type Props = { projects: TrackedProject[]; profile: BillingProfile | null; base: string; onOpen: (id: string) => void; onSaved: () => Promise<void> };
export default function ValueOverview({ projects, profile, base, onOpen, onSaved }: Props) {
  return <section className="studio-panel studio-value" aria-labelledby="studio-value-title">
    <div className="studio-panel-head"><div><p className="studio-eyebrow">TES CLIENTS</p><h2 id="studio-value-title">Ce que tu leur apportes</h2></div></div>
    {projects.length ? <div className="studio-value-list">{[...projects].sort((a, b) => severity.indexOf(a.value.status) - severity.indexOf(b.value.status)).map(({ id, name, value }) => <button type="button" key={id} onClick={() => onOpen(id)}>
      <span><strong>{name}</strong><small>{value.costCents === null ? 'Ajoute ton tarif accepté pour comparer' : `${euroText(value.measuredCents, true)} de gains mesurés par an, pour ${euroText(value.costCents, true)} de coût`}</small></span>
      <span className="studio-value-back">{value.perEuro === null || value.status === 'open' ? '' : `${perEuroText(value.perEuro)} pour 1 €`}</span>
      <StatusTag value={value}/>
    </button>)}</div> : <div className="studio-empty">Aucune mission client en cours. Le type d’un projet se choisit dans sa fiche.</div>}
    <div className="studio-value-settings">{profile ? <SettingsForm key={base} profile={profile} base={base} onSaved={onSaved}/> : <p>Enregistre d’abord tes coordonnées de facturation, dans Facturation, pour changer les réglages.</p>}</div>
  </section>;
}

const numbers: { key: ValueNumber; label: string }[] = [
  { key: 'alertRed', label: 'Rouge sous, en euros pour 1 € payé' }, { key: 'alertOrange', label: 'Orange sous, en euros pour 1 € payé' },
  { key: 'alertCoverage', label: 'Jours à chiffrer avant l’alerte, en %' }, { key: 'dollarValue', label: 'Un dollar vaut, en euros' },
  { key: 'daysPerWeek', label: 'Jours travaillés par semaine' }, { key: 'weeksPerYear', label: 'Semaines travaillées par an' },
  { key: 'marketRate', label: 'Prix du marché par jour, en euros' },
];
const settingKeys = [...numbers.map(({ key }) => key), 'marketSource', 'marketDate'];

/** `base` is the token of the profile file as last read; the server refuses the save when Drive holds a newer one. */
function SettingsForm({ profile, base, onSaved }: { profile: BillingProfile; base: string; onSaved: () => Promise<void> }) {
  const [data, setData] = useState<Record<string, string>>(() => Object.fromEntries(settingKeys.map(key => [key, profile[key] || ''])));
  const [notice, setNotice] = useState('');
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const input = (key: string) => ({ value: data[key], 'aria-invalid': wrong === key || undefined, onChange: (event: { target: { value: string } }) => { setData({ ...data, [key]: event.target.value }); setWrong(''); } });
  async function save(event: FormEvent) {
    event.preventDefault(); setNotice('');
    const problem = valueSettingsProblem(data);
    if (problem) { setWrong(problem.field); setNotice(`${numbers.find(({ key }) => key === problem.field)?.label || 'Relevé le'} : ${problem.message}`); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/studio/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, ...data, base }) });
      const result = await response.json();
      if (!response.ok) { setStale(response.status === 409); throw new Error(result.error); }
      // The new token gives the form a new key: it starts again from what Drive holds.
      await onSaved();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Enregistrement impossible.'); }
    finally { setBusy(false); }
  }
  return <details className="studio-urssaf-settings"><summary>Réglages du calcul</summary><form onSubmit={save}>
    <div className="studio-form-grid">
      {numbers.map(({ key, label }) => <label key={key}>{label}<input inputMode="decimal" maxLength={12} placeholder={valueNumbers[key].default === null ? 'Aucun' : `Par défaut : ${valueNumbers[key].default}`} {...input(key)}/></label>)}
      <label>Relevé le<input type="date" {...input('marketDate')}/></label>
      <label className="wide">Source du prix du marché<input maxLength={200} placeholder="Ex. nom du baromètre, métier, expérience, région" {...input('marketSource')}/></label>
    </div>
    <p>Un projet peut avoir ses propres jours, semaines et prix du marché, dans son onglet Valeur.</p>
    <button className="studio-secondary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les réglages'}</button>
    {notice && <p role="status">{notice}{stale && <> <button type="button" className="studio-secondary" disabled={busy} onClick={() => void onSaved()}>Recharger</button></>}</p>}
  </form></details>;
}
