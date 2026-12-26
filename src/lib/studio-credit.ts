import { copyClientToInvoice, type StudioContact } from './studio-billing';
import { dueCents, invoiceCents, invoicePaid } from './studio-collection';
import { invoiceLanguage, partialCreditLine } from './studio-invoice-i18n';
import { displayCents, formatCents, linesForDraft, linesTotal } from './studio-invoice-lines';
import { invoiceNumberParts, isCredit, supersededInvoiceIds, validInvoiceDate } from './studio-invoice-policy';
import { newInvoice, type BillingProfile } from './studio-profile';
import { paidTwin, sameClient } from './studio-same-work';

// Credit notes (« avoirs »). A paid invoice is never changed nor replaced: a credit note, with its own number, cancels all
// or part of it. The money already received stays where it is, on its day. The credit note is then deducted from one later
// invoice of the same client, or the money is given back. Pure, safe for client code.

type Data = Record<string, string>;
type CreditRecord = { id: string; kind: string; data: Data; problem?: string };

/** The credit notes made on an invoice, the oldest first. */
export const creditsOn = <T extends CreditRecord>(id: string, records: T[]): T[] =>
  records.filter(record => record.kind === 'invoice' && !!record.data.issuedAt && record.data.creditsInvoiceId === id).sort((a, b) => a.data.issuedAt.localeCompare(b.data.issuedAt));

/** What a new credit note may still cancel: never more than the money received for the invoice. */
export const creditLeft = (original: CreditRecord, records: CreditRecord[]): number =>
  (dueCents(original.data) ?? 0) - creditsOn(original.id, records).reduce((sum, credit) => sum + (invoiceCents(credit.data.amount) ?? 0), 0);

/** A credit note whose file cannot be read: nobody knows which invoice it cancels. */
export function unreadableCredit(records: CreditRecord[]): string | null {
  const lost = records.find(({ kind, problem, data }) => kind === 'invoice' && !!problem && !data.issuedAt && /^AV\d/i.test(data.invoiceNumber || ''));
  return lost ? `L’avoir ${lost.data.invoiceNumber} est illisible : corrige d’abord son fichier dans Google Drive.` : null;
}

/** Why no credit note can be made on an invoice, or null. */
export function creditProblem(original: CreditRecord | undefined, records: CreditRecord[]): string | null {
  if (!original || original.kind !== 'invoice') return 'Facture introuvable.';
  const { data } = original;
  if (original.problem) return 'Le fichier de cette facture est à corriger dans Google Drive.';
  if (isCredit(data)) return 'Un avoir ne s’annule pas par un autre avoir.';
  if (!data.issuedAt || !invoicePaid(data)) return `${data.invoiceNumber || 'Cette facture'} n’est pas payée : fais une rectificative, pas un avoir.`;
  if (data.declared !== 'yes') return `Coche d’abord « À déclarer » sur ${data.invoiceNumber} : tu as reçu cet argent.`;
  if (Number((data.vat || '0').replace(',', '.')) !== 0 || (data.taxRegime && data.taxRegime !== 'franchise')) return 'Cette facture contient de la TVA : son avoir ne peut pas être fait ici.';
  if (!invoiceNumberParts(data.invoiceNumber || '') || !validInvoiceDate(data.issueDate)) return 'Le numéro et la date de la facture doivent être valides.';
  return creditLeft(original, records) > 0 ? unreadableCredit(records) : `${data.invoiceNumber} est déjà entièrement annulée.`;
}
export const creditAmountProblem = (cents: number | null, left: number): string | null =>
  cents !== null && cents > 0 && cents <= left ? null : `Le montant doit être entre 0,01 € et ${displayCents(left)}.`;

/** An old import may lack the address of its client, which a credit note must show: it is then read from its contact, else from one that carries that name. */
function clientOf(data: Data, contacts: StudioContact[]): Data {
  if (data.client && data.clientAddress) return data;
  const named = ({ data: contact }: StudioContact) => !!(contact.billingAddress || contact.registeredAddress) && [contact.legalName, contact.company, contact.name].some(client => sameClient({ client: data.client || '' }, { client: client || '' }));
  const contact = contacts.find(item => item.id === data.clientId) || contacts.find(named);
  return { ...(contact && copyClientToInvoice({}, contact)), ...Object.fromEntries(Object.entries(data).filter(([, value]) => value)) };
}

/** The whole content of a credit note, made from the records only: the lines of the invoice when all its price is cancelled, else one line that says what it is. */
export function newCredit({ id, data }: { id: string; data: Data }, profile: BillingProfile | null, cents: number, day: string, contacts: StudioContact[]): Data {
  const seller = newInvoice(profile);
  const whole = cents === invoiceCents(data.amount);
  const own = linesForDraft(data);
  // The lines of an old import may not add up to its price: the credit note then says it in one line.
  const lines = whole && linesTotal(own) === cents ? own : [{ name: whole ? data.name : partialCreditLine(data.invoiceNumber, invoiceLanguage(data.language)), description: '', quantity: '1', unitPrice: formatCents(cents) }];
  const copy = (from: Data, ...fields: string[]) => Object.fromEntries(fields.map(field => [field, from[field] || '']));
  return {
    ...copy(seller, 'seller', 'sellerAddress', 'siren', 'sellerSiret', 'taxRegime'),
    ...copy(clientOf(data, contacts), 'language', 'clientId', 'client', 'clientAddress', 'clientAddressSource', 'clientEmail', 'clientSiret', 'clientSiren', 'clientVatNumber', 'purchaseOrder'),
    // Nobody chose the billing mode of an import, and it may not be the one printed on it: « quantity » and « price » are always true.
    billingMode: whole && data.historical !== 'yes' ? data.billingMode || '' : 'services', name: lines[0].name, items: JSON.stringify(lines), amount: formatCents(cents),
    issueDate: day, status: 'Non payé', declared: '', creditsInvoiceId: id, creditsInvoiceNumber: data.invoiceNumber, creditsInvoiceDate: data.issueDate,
  };
}

/** The invoice that deducts a credit note. Replaced by a correction, it no longer counts and the credit note is free again. */
export function deductedBy<T extends CreditRecord>(id: string, records: T[]): T | undefined {
  const replaced = supersededInvoiceIds(records);
  return records.find(record => record.kind === 'invoice' && !!record.data.issuedAt && record.data.deductsCreditId === id && !replaced.has(record.id));
}

/** What became of a credit note. `open`: owed to the client. */
export type CreditState = 'open' | 'deducted' | 'refunded';
export const creditState = (credit: CreditRecord, records: CreditRecord[]): CreditState =>
  invoicePaid(credit.data) ? 'refunded' : deductedBy(credit.id, records) ? 'deducted' : 'open';
/** True when the client has not received a credit note yet, unless it goes with the unsent invoice that deducts it. */
export const creditToSend = (credit: CreditRecord, records: CreditRecord[]): boolean => credit.data.unsent === 'yes' && deductedBy(credit.id, records)?.data.unsent !== 'yes';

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

/** The unsent invoices a credit note may be deducted from. Not one that bills again a work already paid: that one should rather not be sent. */
export const creditTakers = <T extends CreditRecord>(credit: CreditRecord, records: T[]): T[] => creditState(credit, records) !== 'open' ? []
  : records.filter(record => record.kind === 'invoice' && record.data.unsent === 'yes' && !record.data.deductsCreditId && !deductionProblem(record, credit, records) && !paidTwin(record, records));

/** The credit note to deduct from an unsent invoice before sending it: the oldest one owed to that client that fits in it, else the oldest. */
export function creditToDeduct<T extends CreditRecord>(invoice: CreditRecord, records: T[]): { credit: T; fits: boolean } | undefined {
  const { data } = invoice;
  if (isCredit(data) || data.unsent !== 'yes' || data.declared !== 'yes' || data.deductsCreditId) return undefined;
  const owed = records.filter(({ id, kind, problem, data: credit }) => kind === 'invoice' && !problem && !!credit.issuedAt && isCredit(credit) && !invoicePaid(credit) && sameClient(data, credit) && !deductedBy(id, records))
    .sort((a, b) => a.data.issuedAt.localeCompare(b.data.issuedAt));
  const fitting = owed.find(credit => !deductionProblem(invoice, credit, records));
  return owed.length ? { credit: fitting || owed[0], fits: !!fitting } : undefined;
}

/**
 * An unsent invoice bills a work that another one was already paid for. `excess`: what a credit note should take off the paid one
 * to bring it down to this price, when it can take that much. `corrected`: the credit note that has already done so, which makes
 * this invoice a duplicate.
 */
export function duplicateOf(paid: CreditRecord, invoice: Data, records: CreditRecord[]): { creditable: boolean; excess: number; corrected?: string } {
  const creditable = !creditProblem(paid, records);
  const left = creditLeft(paid, records);
  const gap = left + (invoiceCents(paid.data.deductedAmount) ?? 0) - (invoiceCents(invoice.amount) ?? 0);
  return { creditable, excess: creditable && gap > 0 && gap <= left ? gap : 0, corrected: gap === 0 ? creditsOn(paid.id, records).at(-1)?.data.invoiceNumber : undefined };
}

/** Why the correction of an invoice can no longer be deleted, or null: that invoice would count again, with a credit note that was used elsewhere since. */
export function correctionLock({ id, data }: { id: string; data: Data }, records: CreditRecord[]): string | null {
  const original = records.find(record => !!data.replacesInvoiceId && record.id === data.replacesInvoiceId);
  const credit = records.find(record => !!original?.data.deductsCreditId && record.id === original.data.deductsCreditId);
  if (!original || !credit) return null;
  const user = deductedBy(credit.id, records);
  const used = invoicePaid(credit.data) ? 'déjà remboursé' : user && user.id !== id ? `déjà déduit de ${user.data.invoiceNumber}` : '';
  return used ? `Sans cette rectificative, ${original.data.invoiceNumber} compterait de nouveau avec l’avoir ${credit.data.invoiceNumber}, ${used}. Garde-la.` : null;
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

/** The only credit note that may be deleted: the last of its series, never sent, given back nor deducted. Deleting it leaves no gap. */
export function deletableCreditId(records: { id: string; data: Data }[]): string | null {
  const numberOf = (record: { data: Data }) => invoiceNumberParts(record.data.invoiceNumber || '')?.number ?? 0;
  const last = records.filter(({ data }) => !!data.issuedAt && isCredit(data)).sort((a, b) => numberOf(b) - numberOf(a))[0];
  const kept = !last || last.data.unsent !== 'yes' || !!last.data.sentAt || invoicePaid(last.data) || records.some(({ data }) => data.deductsCreditId === last.id);
  return kept ? null : last.id;
}

/** Whether the links between credit notes and invoices hold together, in a backup laid over what is already there. */
export function creditLinksHold(records: CreditRecord[]): boolean {
  const byId = new Map(records.filter(record => record.kind === 'invoice').map(record => [record.id, record]));
  return [...byId.values()].every(record => {
    const { data } = record;
    if (isCredit(data)) {
      const original = byId.get(data.creditsInvoiceId);
      if (!original || isCredit(original.data) || original.data.invoiceNumber !== data.creditsInvoiceNumber || original.data.issueDate !== data.creditsInvoiceDate || creditLeft(original, records) < 0 || creditLock(original.data, creditsOn(original.id, records))) return false;
    }
    if (!data.deductsCreditId || deductedBy(data.deductsCreditId, records)?.id !== record.id) return !data.deductsCreditId || supersededInvoiceIds(records).has(record.id);
    const credit = byId.get(data.deductsCreditId);
    return !deductionProblem(record, credit, records) && credit!.data.invoiceNumber === data.deductsCreditNumber && invoiceCents(credit!.data.amount) === invoiceCents(data.deductedAmount);
  });
}
