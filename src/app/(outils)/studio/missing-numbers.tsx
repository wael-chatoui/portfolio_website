'use client';

import { useRef, useState, type FormEvent } from 'react';
import { explainMissing, numberNotes, type NumberNote } from '@/lib/studio-numbering';
import { plural } from '@/lib/studio-plural';
import type { BillingProfile } from '@/lib/studio-profile';
import { keepFocus } from './keep-focus';
import { saveProfileFields } from './save-profile';

type Props = { missing: string[]; profile: BillingProfile; base: string; onSaved: () => Promise<void> };

/** The version before this one refuses a profile with a longer unknown field: going back to it must stay possible. */
const maxNotes = 2000;

/** Numbers of the series that no invoice carries. Each one is imported, or explained once and for all. */
export default function MissingNumbers({ missing, profile, base, onSaved }: Props) {
  const { open, explained } = explainMissing(missing, profile.numberNotes);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const summary = useRef<HTMLElement>(null);
  if (!missing.length) return null;

  // Every button waits for the profile to be read again: the next save needs its new token.
  async function save(notes: NumberNote[]) {
    const text = JSON.stringify(notes);
    if (text.length > maxNotes) { setProblem('Il n’y a plus de place : raccourcis tes explications.'); return; }
    setBusy(true); setProblem('');
    setProblem(await saveProfileFields(profile, base, { numberNotes: text }, onSaved));
    setBusy(false);
    keepFocus(() => summary.current);
  }
  const others = (number: string) => numberNotes(profile.numberNotes).filter(note => note.number !== number);
  function explain(event: FormEvent, number: string) {
    event.preventDefault();
    const reason = (reasons[number] || '').trim();
    if (reason && !busy) void save([...others(number), { number, reason }]);
  }

  return <details className="studio-profile studio-numbers" id="studio-numbers" open={open.length > 0}>
    <summary ref={summary}>{open.length ? `${plural(open.length, 'numéro')} à expliquer` : `Numéros expliqués (${explained.length})`}</summary>
    {open.length > 0 && <><p>Encaissée ou encore due ? Importe son PDF. Jamais envoyée, annulée ou remplacée ? Classe seulement le numéro, et garde son PDF s’il existe.</p>
      {open.map(number => <form key={number} onSubmit={event => explain(event, number)}>
        <label><strong>{number}</strong><input value={reasons[number] || ''} maxLength={80} disabled={busy} placeholder="Ex. jamais émise" onChange={event => setReasons({ ...reasons, [number]: event.target.value })}/></label>
        <button className="studio-secondary" disabled={busy || !reasons[number]?.trim()} aria-label={`Classer ${number}`}>Classer</button>
      </form>)}</>}
    {explained.length > 0 && <ul>{explained.map(({ number, reason }) => <li key={number}><span><strong>{number}</strong> · {reason}</span><button type="button" disabled={busy} aria-label={`Retirer l’explication de ${number}`} onClick={() => void save(others(number))}>Retirer</button></li>)}</ul>}
    {problem && <p className="studio-error" role="alert">{problem}</p>}
  </details>;
}
