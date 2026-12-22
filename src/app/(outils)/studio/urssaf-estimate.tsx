'use client';

import { useState, type FormEvent } from 'react';
import type { RevenuePeriod } from '@/lib/studio-collection';
import type { BillingProfile } from '@/lib/studio-profile';
import { acreEndDate, ratesCheckedYear, urssafActivities, urssafEstimate, urssafSettings } from '@/lib/studio-urssaf';

const money = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n / 100);
const percent = (rate: number) => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(rate / 100)} %`;
const shortDate = (value: string) => value.split('-').reverse().join('/');

/** `base` is the token of the profile file as last read; the server refuses the save when Drive holds a newer one. */
type Props = { records: { id?: string; kind: string; data: Record<string, string> }[]; period: RevenuePeriod; today: string; profile: BillingProfile | null; base: string; onSaved: () => Promise<void> };
export default function UrssafEstimate({ records, period, today, profile, base, onSaved }: Props) {
  const settings = urssafSettings(profile);
  const estimate = settings && urssafEstimate(records, period, today, settings);
  const acreEnd = settings && acreEndDate(settings.acreStart);
  return <div className="studio-urssaf">
    <span>À payer à l’Urssaf, estimation</span>
    {estimate ? <><strong>{money(estimate.total)}</strong>
      {estimate.lines.map(line => <small key={`${line.rate}-${line.acre}`}>{percent(line.rate)} de {money(line.revenue)}{line.acre ? ', taux réduit par l’ACRE' : ''}{estimate.lines.length > 1 && ` : ${money(line.due)}`}</small>)}
      {acreEnd && <small>{acreEnd < today ? `ACRE terminée le ${shortDate(acreEnd)} : taux plein sur ce qui est encaissé depuis.` : `ACRE jusqu’au ${shortDate(acreEnd)}.`}</small>}
      {estimate.unchecked && <small className="studio-revenue-warning">Calculé avec les taux {ratesCheckedYear}, à vérifier pour cette année.</small>}</>
      : <small>{profile ? 'Choisis ton activité dans « Réglages de l’estimation », ci-dessous.' : 'Enregistre d’abord tes coordonnées de facturation, dans Réglages.'}</small>}
    {profile && <UrssafSettingsForm key={base} profile={profile} base={base} onSaved={onSaved}/>}
  </div>;
}

function UrssafSettingsForm({ profile, base, onSaved }: { profile: BillingProfile; base: string; onSaved: () => Promise<void> }) {
  const [data, setData] = useState({ urssafActivity: profile.urssafActivity || '', activityStart: profile.activityStart || '', acre: profile.acre || '', incomeTaxOption: profile.incomeTaxOption || '' });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/studio/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, ...data, base }) });
      const result = await response.json();
      if (!response.ok) { setStale(response.status === 409); throw new Error(result.error); }
      // The new token gives the form a new key: it starts again from what Drive holds.
      await onSaved();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Enregistrement impossible.'); }
    finally { setBusy(false); }
  }
  return <details className="studio-urssaf-settings"><summary>Réglages de l’estimation</summary><form onSubmit={save}>
    <div className="studio-form-grid">
      <label>Activité déclarée à l’Urssaf<select required value={data.urssafActivity} onChange={event => setData({ ...data, urssafActivity: event.target.value })}><option value="">À choisir</option>{urssafActivities.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
      <label>Début d’activité<input type="date" required={data.acre === 'yes'} value={data.activityStart} onChange={event => setData({ ...data, activityStart: event.target.value })}/></label>
    </div>
    <label className="studio-urssaf-check"><input type="checkbox" checked={data.acre === 'yes'} onChange={event => setData({ ...data, acre: event.target.checked ? 'yes' : '' })}/> J’ai obtenu l’ACRE</label>
    <label className="studio-urssaf-check"><input type="checkbox" checked={data.incomeTaxOption === 'yes'} onChange={event => setData({ ...data, incomeTaxOption: event.target.checked ? 'yes' : '' })}/> Je paie l’impôt sur le revenu avec mes cotisations (versement libératoire)</label>
    <p>L’ACRE s’arrête à la fin du troisième trimestre qui suit celui du début d’activité. L’estimation compte les cotisations et la formation professionnelle, sans la taxe de chambre de commerce ou de métiers.</p>
    <button className="studio-secondary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les réglages'}</button>
    {notice && <p role="status">{notice}{stale && <> <button type="button" className="studio-secondary" disabled={busy} onClick={() => void onSaved()}>Recharger</button></>}</p>}
  </form></details>;
}
