'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { BillingProfile } from '@/lib/studio-profile';
import { invoiceText } from '@/lib/studio-invoice-i18n';
import { invoiceTerms } from '@/lib/studio-invoice-policy';
import { defaultDueDays, invoiceSettingKeys, invoiceSettingsProblem, maxDueDays, maxPrintedLine, type InvoiceSettingKey } from '@/lib/studio-invoice-settings';

const texts: { key: InvoiceSettingKey; label: string; original: string; max: number }[] = [
  { key: 'invoicePaymentLine', label: 'Ligne de paiement', original: invoiceText.fr.bankTransfer, max: maxPrintedLine },
  { key: 'invoiceThanks', label: 'Remerciement', original: invoiceText.fr.thanks, max: maxPrintedLine },
  { key: 'invoiceDiscountTerms', label: 'Escompte', original: invoiceTerms.discountTerms, max: 300 },
  { key: 'invoiceLatePenalty', label: 'Pénalités de retard', original: invoiceTerms.latePenalty, max: 300 },
  { key: 'invoiceRecoveryTerms', label: 'Indemnité de recouvrement', original: invoiceTerms.recoveryTerms, max: 300 },
];
const labels: Partial<Record<InvoiceSettingKey, string>> = { invoiceDueDays: 'Délai de paiement', invoiceBillingMode: 'Mode de facturation', invoiceLanguage: 'Langue', ...Object.fromEntries(texts.map(item => [item.key, item.label])) };
/** A choice written by hand with its default value reads as the empty choice of the list. */
const read = (profile: BillingProfile | null) => Object.fromEntries(invoiceSettingKeys.map(key => {
  const value = profile?.[key] || '';
  return [key, (key === 'invoiceBillingMode' && value === 'daily') || (key === 'invoiceLanguage' && value === 'fr') ? '' : value];
})) as Record<InvoiceSettingKey, string>;

/** `base` is the token of the profile file as last read; the server refuses the save when Drive holds a newer one. */
export default function InvoiceSettingsForm({ profile, base, onSaved }: { profile: BillingProfile | null; base: string; onSaved: () => Promise<void> }) {
  const [data, setData] = useState(() => read(profile));
  const [notice, setNotice] = useState('');
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const reloading = useRef(false);
  // After « Recharger », the form takes the version now in Drive.
  useEffect(() => {
    if (!reloading.current) return;
    reloading.current = false;
    setData(read(profile)); setStale(false); setNotice(''); setWrong('');
  }, [profile]);
  const input = (key: InvoiceSettingKey) => ({ value: data[key], 'aria-invalid': wrong === key || undefined, onChange: (event: { target: { value: string } }) => { setData({ ...data, [key]: event.target.value }); setWrong(''); setNotice(''); } });
  async function save(event: FormEvent) {
    event.preventDefault(); setNotice('');
    const typed = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value.trim()]));
    const problem = invoiceSettingsProblem(typed);
    if (problem) { setWrong(problem.field); setNotice(`${labels[problem.field]} : ${problem.message}`); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/studio/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...profile, ...typed, base }) });
      const result = await response.json();
      if (!response.ok) { setStale(response.status === 409); throw new Error(result.error); }
      setStale(false); await onSaved(); setNotice('Réglages enregistrés pour les nouvelles factures.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Enregistrement impossible.'); }
    finally { setBusy(false); }
  }
  return <details className="studio-profile"><summary>Réglages des factures</summary>
    {!profile ? <p>Enregistre d’abord tes coordonnées de facturation, ci-dessus, pour changer les réglages.</p> : <>
      <p>Ils servent aux nouvelles factures et aux brouillons pas encore créés. Une facture créée ne change jamais. Un champ vide garde la valeur d’origine.</p>
      <form onSubmit={save} noValidate>
        <div className="studio-form-grid">
          <label>Délai de paiement, en jours<input inputMode="numeric" maxLength={3} placeholder={`Par défaut : ${defaultDueDays}`} {...input('invoiceDueDays')}/></label>
          <label>Mode de facturation<select {...input('invoiceBillingMode')}><option value="">TJM, au jour (par défaut)</option><option value="services">Prestations</option></select></label>
          <label>Langue<select {...input('invoiceLanguage')}><option value="">Français (par défaut)</option><option value="en">English</option></select></label>
          {texts.map(({ key, label, original, max }) => <label key={key} className="wide">{label}<textarea rows={2} maxLength={max} placeholder={original} {...input(key)}/></label>)}
        </div>
        <p>0 jour veut dire « à réception » ; {maxDueDays} jours après la date de facture est le plafond légal. Un texte que tu écris est imprimé tel quel, aussi sur les factures en anglais ; un champ vide garde le texte d’origine, traduit.</p>
        <button className="studio-secondary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer les réglages'}</button>
        {notice && <p role={wrong ? 'alert' : 'status'}>{notice}{stale && <> <button type="button" className="studio-secondary" disabled={busy} onClick={() => { reloading.current = true; void onSaved(); }}>Recharger</button></>}</p>}
      </form>
    </>}
  </details>;
}
