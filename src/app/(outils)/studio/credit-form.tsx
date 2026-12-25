'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { invoiceCents } from '@/lib/studio-collection';
import { creditAmountProblem, creditLeft } from '@/lib/studio-credit';
import { displayCents, normalizeAmount } from '@/lib/studio-invoice-lines';
import type { RecordItem } from '@/lib/studio-save-queue';

type Props = {
  /** The paid invoice to cancel, all or in part. */
  original: RecordItem;
  records: RecordItem[];
  backLabel: string;
  /** A creation that was refused: why, and the amount that was asked. */
  refused?: { reason: string; amount: string };
  onCreate: (cents: number) => void;
  onBack: () => void;
};

/** How much of a paid invoice is cancelled. Everything else in the credit note comes from that invoice. */
export default function CreditForm({ original, records, backLabel, refused, onCreate, onBack }: Props) {
  const left = creditLeft(original, records);
  const asked = refused && invoiceCents(refused.amount);
  const [part, setPart] = useState(!!asked && asked !== left);
  const [amount, setAmount] = useState(asked && asked !== left ? refused.amount.replace('.', ',') : '');
  const [problem, setProblem] = useState(refused?.reason || '');
  const sent = useRef(false);
  const whole = left === invoiceCents(original.data.amount);
  const { deductsCreditNumber, deductedAmount } = original.data;

  function create(event: FormEvent) {
    event.preventDefault();
    const cents = part ? invoiceCents(normalizeAmount(amount)) : left;
    const wrong = creditAmountProblem(cents, left);
    setProblem(wrong || '');
    // Two clicks before the page changes make one credit note.
    if (cents === null || wrong || sent.current) return;
    sent.current = true;
    onCreate(cents);
  }

  return <section className="studio-invoice-page" aria-labelledby="studio-invoice-title">
    <header className="studio-invoice-head">
      <button type="button" className="studio-invoice-back" onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>{backLabel}</button>
      <div><div><h1 id="studio-invoice-title" tabIndex={-1}>Créer un avoir sur {original.data.invoiceNumber}</h1><p>{original.data.client}</p></div></div>
    </header>
    <form className="studio-panel studio-credit-form" onSubmit={create}>
      <p>Un avoir annule tout ou partie du prix d’une facture payée. Il a son numéro et son PDF. Tu pourras ensuite le déduire d’une autre facture de ce client.</p>
      <label><input type="radio" name="credit" checked={!part} onChange={() => { setPart(false); setProblem(''); }}/> {whole ? 'Toute la facture' : 'Tout le reste'} ({displayCents(left)})</label>
      <label><input type="radio" name="credit" checked={part} onChange={() => { setPart(true); setProblem(''); }}/> Une partie seulement</label>
      {part && <label className="studio-credit-amount">Montant de l’avoir, en euros<input autoFocus={!refused} inputMode="decimal" value={amount} aria-invalid={!!problem || undefined} onChange={event => { setAmount(event.target.value); setProblem(''); }}/></label>}
      {deductsCreditNumber && <p>{original.data.invoiceNumber} a déduit l’avoir {deductsCreditNumber} ({displayCents(invoiceCents(deductedAmount))}). Le studio ne sait pas rendre cette somme : si tu annules tout, rends-la à part et retire-la toi-même de ta déclaration Urssaf.</p>}
      {problem && <p className="studio-error" role="alert">{problem}</p>}
      <div><button className="studio-primary">Créer l’avoir</button><button type="button" className="studio-secondary" onClick={onBack}>Retour</button></div>
    </form>
  </section>;
}
