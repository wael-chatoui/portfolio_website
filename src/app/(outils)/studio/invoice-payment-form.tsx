import type { ReactNode } from 'react';
import { invoicePaymentMethods } from '@/lib/studio-registers';

export type InvoicePayment = { day: string; method: string };
type Props = {
  payment: InvoicePayment;
  onEdit: (payment: InvoicePayment) => void;
  /** Day of the invoice, asked for in the list only: a payment received before the invoice was made is typed on its page. */
  earliest?: string;
  today: string;
  /** Nothing can be confirmed for now. */
  disabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
};

/** The day and the method of a payment, asked before an invoice is marked as paid: the day decides the URSSAF period. */
export default function InvoicePaymentForm({ payment, onEdit, earliest, today, disabled = false, onConfirm, onCancel, children }: Props) {
  return <form className="studio-paid-date" onSubmit={event => { event.preventDefault(); if (payment.day && !disabled) onConfirm(); }}
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onCancel(); } }}>
    <label>Encaissée le <input type="date" required autoFocus min={earliest || undefined} max={today} value={payment.day} onChange={event => onEdit({ ...payment, day: event.target.value })}/></label>
    <label>Mode de paiement <select value={payment.method} onChange={event => onEdit({ ...payment, method: event.target.value })}>{invoicePaymentMethods.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
    <button type="submit" className="studio-secondary" disabled={disabled}>Valider</button>
    <button type="button" onClick={onCancel}>Annuler</button>
    {children}
  </form>;
}
