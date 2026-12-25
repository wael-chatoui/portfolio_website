'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { BillingProfile } from '@/lib/studio-profile';

/** `base` is the token of the profile file as last read; the server refuses the save when Drive holds a newer one. */
// Only these are sent: the other settings of Profil.md keep what Drive holds, even when saved after this form was opened.
const ownKeys = ['name', 'siren', 'siret', 'iban', 'invoiceSequence', 'registeredAddress'];
/** `numbered`: an invoice exists, so the numbers follow it and are no longer set here. */
type Props = { profile: BillingProfile | null; base: string; numbered: boolean; onSaved: () => Promise<void> };
export default function BillingProfileForm({ profile, base, numbered, onSaved }: Props) {
  const [data, setData] = useState<BillingProfile>(profile || {});
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const reloading = useRef(false);
  // After « Recharger », the form takes the version now in Drive.
  useEffect(() => {
    if (!reloading.current) return;
    reloading.current = false;
    setData(profile || {}); setStale(false); setNotice('');
  }, [profile]);
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/studio/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, ...Object.fromEntries(ownKeys.map(key => [key, data[key] || ''])), base }) });
      const result = await response.json();
      if (!response.ok) { setStale(response.status === 409); throw new Error(result.error); }
      setStale(false); await onSaved(); setNotice('Coordonnées enregistrées pour les nouvelles factures.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Enregistrement impossible.'); }
    finally { setBusy(false); }
  }
  const field = (key: string, label: string) => <label>{label}<input required={key === 'name'} value={data[key] || ''} onChange={e => setData({ ...data, [key]: e.target.value })} /></label>;
  return <details className="studio-profile"><summary>Mes coordonnées de facturation</summary><p>Ces informations privées sont copiées dans tes nouvelles factures. Un changement ne modifie pas les factures existantes.{!numbered && ' Pour la numérotation, saisis uniquement les chiffres du dernier numéro utilisé.'}</p><form onSubmit={save}><div className="studio-form-grid">{field('name', 'Nom ou entreprise')}{field('siren', 'SIREN')}{field('siret', 'SIRET')}{field('iban', 'IBAN')}{!numbered && field('invoiceSequence', 'Dernier numéro de facture (chiffres)')}<label className="wide">Adresse professionnelle<textarea rows={2} value={data.registeredAddress || ''} onChange={e => setData({ ...data, registeredAddress: e.target.value })}/></label></div><button className="studio-primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer mes coordonnées'}</button>{notice && <p role="status">{notice}{stale && <> <button type="button" className="studio-secondary" disabled={busy} onClick={() => { reloading.current = true; void onSaved(); }}>Recharger</button></>}</p>}</form></details>;
}
