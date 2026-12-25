import { dueCents, invoiceCents, invoicePaid } from './studio-collection';
import { isCredit, supersededInvoiceIds } from './studio-invoice-policy';
import { sameClient } from './studio-same-work';

// Credit notes (« avoirs »). A paid invoice is never changed nor replaced: a credit note, with its own number, cancels all
// or part of it. The money already received stays where it is, on its day. The credit note is then deducted from one later
// invoice of the same client, or the money is given back. Pure, safe for client code.

type Data = Record<string, string>;
type CreditRecord = { id: string; kind: string; data: Data; problem?: string };

/** The credit notes made on an invoice, the oldest first. */
export const creditsOn = <T extends CreditRecord>(id: string, records: T[]): T[] =>
  records.filter(record => record.kind === 'invoice' && !!record.data.issuedAt && record.data.creditsInvoiceId === id).sort((a, b) => a.data.issuedAt.localeCompare(b.data.issuedAt));

/** The invoice that deducts a credit note. Replaced by a correction, it no longer counts and the credit note is free again. */
export function deductedBy<T extends CreditRecord>(id: string, records: T[]): T | undefined {
  const replaced = supersededInvoiceIds(records);
  return records.find(record => record.kind === 'invoice' && !!record.data.issuedAt && record.data.deductsCreditId === id && !replaced.has(record.id));
}

/** `unsent`: to send. `open`: owed to the client. */
export type CreditState = 'unsent' | 'open' | 'deducted' | 'refunded';
export function creditState(credit: CreditRecord, records: CreditRecord[]): CreditState {
  if (invoicePaid(credit.data)) return 'refunded';
  if (deductedBy(credit.id, records)) return 'deducted';
  return credit.data.unsent === 'yes' ? 'unsent' : 'open';
}

/** Why a credit note cannot be deducted from an invoice, or null. */
export function deductionProblem(invoice: { id: string; data: Data }, credit: CreditRecord | undefined, records: CreditRecord[]): string | null {
  if (!credit || credit.kind !== 'invoice' || credit.problem || !credit.data.issuedAt || !isCredit(credit.data)) return 'Avoir introuvable ou illisible.';
  if (invoicePaid(credit.data)) return 'Cet avoir a déjà été remboursé.';
  const user = deductedBy(credit.id, records);
  if (user && user.id !== invoice.id) return `Cet avoir est déjà déduit de ${user.data.invoiceNumber}.`;
  if (!sameClient(invoice.data, credit.data)) return 'Cet avoir est à un autre client.';
  if (invoice.data.declared !== 'yes') return 'Coche d’abord « À déclarer » sur cette facture.';
  return (invoiceCents(credit.data.amount) ?? Infinity) > (invoiceCents(invoice.data.amount) ?? 0) ? 'Cet avoir est plus grand que cette facture.' : null;
}

/** What credit notes hold still on an invoice, or null: they exist because its money was received and declared. */
export function creditLock(updated: Data, credits: CreditRecord[]): string | null {
  const number = updated.invoiceNumber;
  if (credits.length && (!invoicePaid(updated) || updated.declared !== 'yes')) return `${number} a un avoir : elle reste payée et « À déclarer ».`;
  const refund = credits.filter(credit => invoicePaid(credit.data)).sort((a, b) => a.data.paidAt.localeCompare(b.data.paidAt))[0];
  if (refund && (updated.paidAt || updated.issueDate) > refund.data.paidAt) return `La date d’encaissement ne peut pas être après le remboursement de ${refund.data.invoiceNumber}.`;
  if (!updated.deductsCreditId) return null;
  if (updated.declared !== 'yes') return `${number} déduit un avoir : elle reste « À déclarer ».`;
  return invoicePaid(updated) && dueCents(updated) === 0 ? `Rien à encaisser : l’avoir ${updated.deductsCreditNumber} couvre toute la facture.` : null;
}
