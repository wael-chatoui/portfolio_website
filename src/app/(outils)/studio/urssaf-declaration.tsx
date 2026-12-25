'use client';

import { useRef, useState, type FormEvent } from 'react';
import { invoiceCents, type RevenuePeriod } from '@/lib/studio-collection';
import { normalizeAmount } from '@/lib/studio-invoice-lines';
import type { BillingProfile } from '@/lib/studio-profile';
import { declarationGaps, declarationOf, periodToDeclare, receivedIn, urssafDeclarations, withDeclaration, withoutDeclaration, type UrssafDeclaration } from '@/lib/studio-urssaf';
import { keepFocus } from './keep-focus';
import { saveProfileFields } from './save-profile';

const money = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n / 100);
const shortDate = (value: string) => value.split('-').reverse().join('/');
const span = ({ from, to }: { from: string; to: string }) => `du ${shortDate(from)} au ${shortDate(to)}`;

type Shared = { today: string; profile: BillingProfile; base: string; onSaved: () => Promise<void> };
type Records = { id?: string; kind: string; data: Record<string, string> }[];

/** Notes what was declared for the last finished month or quarter, so that a later change of the invoices is seen. */
export function UrssafDeclarationNote({ records, shown, today, profile, base, onSaved }: Shared & { records: Records; shown: RevenuePeriod }) {
  const notes = urssafDeclarations(profile.urssafDeclarations);
  const period = periodToDeclare(shown, notes, today);
  const note = declarationOf(period, notes);
  const now = receivedIn(records, period);
  // What is typed belongs to one period: another one starts again from its own total.
  const [typed, setTyped] = useState({ from: '', to: '', amount: '' });
  const own = typed.from === period.from && typed.to === period.to;
  const amount = own ? typed.amount : (now / 100).toFixed(2).replace('.', ',');
  const cents = invoiceCents(normalizeAmount(amount));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const title = useRef<HTMLSpanElement>(null);
  async function save(urssafDeclarations: string) {
    setBusy(true); setProblem('');
    setProblem(await saveProfileFields(profile, base, { urssafDeclarations }, onSaved));
    setBusy(false);
    keepFocus(() => title.current);
  }
  function declare(event: FormEvent) {
    event.preventDefault();
    if (cents === null) { setProblem('Écris un montant, par exemple 1234,50.'); return; }
    void save(withDeclaration(profile.urssafDeclarations, { ...period, cents, on: today }));
  }
  const label = `D${span(period).slice(1)}`;
  return <div className="studio-urssaf studio-declared">
    <span ref={title} tabIndex={-1}>Déclaration à l’Urssaf</span>
    {note === 'overlap' ? <small>{label} : une partie de cette période est déjà notée.</small>
      : note ? <><small>{label} : {money(note.cents)} déclarés, noté le {shortDate(note.on)}.</small><button type="button" className="studio-side-link" disabled={busy} onClick={() => void save(withoutDeclaration(profile.urssafDeclarations, period))}>Retirer cette note</button></>
      : <form onSubmit={declare}><small>{label} : tes factures donnent {money(now)}.</small>
          <label>Montant déclaré à l’Urssaf<input inputMode="decimal" value={amount} disabled={busy} aria-invalid={cents === null || undefined} onChange={event => { setProblem(''); setTyped({ ...period, amount: event.target.value }); }}/></label>
          <button className="studio-secondary" disabled={busy}>{busy ? 'Enregistrement…' : 'Je l’ai déclaré'}</button></form>}
    {problem && <p className="studio-error" role="alert">{problem}</p>}
  </div>;
}

/** In « À faire »: the invoices of a declared period no longer give what was declared. */
export function UrssafGaps({ gaps, today, profile, base, onSaved }: Shared & { gaps: ReturnType<typeof declarationGaps> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  async function confirm(note: UrssafDeclaration) {
    setBusy(true);
    setProblem(await saveProfileFields(profile, base, { urssafDeclarations: withDeclaration(profile.urssafDeclarations, note) }, onSaved));
    setBusy(false);
    keepFocus(() => document.getElementById('studio-todo-title'));
  }
  return gaps.map(({ now, ...note }) => <li key={note.from + note.to} className="studio-todo-gap">
    <span><strong>Urssaf, {span(note)} : tu as déclaré {money(note.cents)}, tes factures donnent maintenant {money(now)}.</strong><small>Corrige ta déclaration, puis confirme ici.</small>{problem && <small className="studio-error" role="alert">{problem}</small>}</span>
    <button type="button" className="studio-secondary" disabled={busy} onClick={() => void confirm({ ...note, cents: now, on: today })}>J’ai corrigé ma déclaration</button>
  </li>);
}
