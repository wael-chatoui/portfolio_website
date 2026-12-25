import { copyClientToInvoice, type StudioContact } from './studio-billing';
import { formatCents, linesTotal, parseLines, type InvoiceLine } from './studio-invoice-lines';
import { dueDateAfter, invoiceIssueProblem, type InvoiceFieldError } from './studio-invoice-policy';
import type { InvoiceDraft, InvoiceView } from './studio-invoice-page';
import type { RecordItem, SaveFailure, SaveJob } from './studio-save-queue';

// The form of an invoice: what typing in it changes, and what is sent when it is saved. Pure, safe for client code.

type Data = Record<string, string>;
const noTax = (data: Data) => !data.vat || Number(data.vat.replace(',', '.')) === 0;

/** Lays a change over what was already typed: only the fields that moved are kept, so everything else follows the saved record. */
function typed(draft: InvoiceDraft | null, view: InvoiceView, change: (data: Data, own: InvoiceDraft) => Data): InvoiceDraft {
  const own: InvoiceDraft = draft?.key === view.key ? draft : { key: view.key, changes: {} };
  const before = { ...view.held, ...own.changes };
  const after = change(before, own);
  const changes = { ...own.changes };
  for (const field of new Set([...Object.keys(before), ...Object.keys(after)])) if (after[field] !== before[field]) changes[field] = after[field] ?? '';
  return { ...own, changes };
}

export function typeField(draft: InvoiceDraft | null, view: InvoiceView, key: string, value: string, dueDays: number): InvoiceDraft {
  let customDueDate: string | undefined;
  const next = typed(draft, view, (before, own) => {
    const data = { ...before, [key]: value };
    if (key === 'status') {
      data.paymentUnconfirmed = '';
      // Only an import asks for the payment here. Its day is on the bank statement: today would count an old invoice in the current period.
      data.paidAt = value === 'Payé' ? view.base.paidAt || '' : '';
    }
    if (key === 'amount' && data.amountBeforeTax && noTax(data)) data.amountBeforeTax = value;
    if (key === 'clientAddress') data.clientAddressSource = 'manual';
    if (key === 'dueDateMode') {
      customDueDate = before.dueDateMode !== 'default' ? before.dueDate : own.customDueDate;
      if (value === 'custom') data.dueDate = customDueDate ?? before.dueDate;
    }
    if ((key === 'issueDate' || key === 'dueDateMode') && data.dueDateMode === 'default') data.dueDate = dueDateAfter(data.issueDate, dueDays);
    return data;
  });
  return customDueDate === undefined ? next : { ...next, customDueDate };
}

/** Several fields at once, as given by the import of a PDF. */
export const typeFields = (draft: InvoiceDraft | null, view: InvoiceView, fields: Data): InvoiceDraft => typed(draft, view, data => ({ ...data, ...fields }));

/** Copies the billing details of a contact, or goes back to typing them when no contact is given. */
export const typeClient = (draft: InvoiceDraft | null, view: InvoiceView, contact: StudioContact | undefined): InvoiceDraft =>
  typed(draft, view, data => contact ? copyClientToInvoice(data, contact) : { ...data, clientId: '' });

export function typeLines(draft: InvoiceDraft | null, view: InvoiceView, lines: InvoiceLine[]): InvoiceDraft {
  const total = linesTotal(lines);
  const amount = total === null ? '' : formatCents(total);
  return typed(draft, view, data => ({ ...data, items: JSON.stringify(lines), name: lines[0]?.name || '', amount, ...(data.amountBeforeTax && noTax(data) ? { amountBeforeTax: amount } : {}) }));
}

/** Tracking and links of a sent invoice: all that its form may still change. */
const trackingFields = ['status', 'paidAt', 'paymentMethod', 'paymentUnconfirmed', 'declared', 'language', 'projectId'];
/** Said when a change to the content comes too late, from here or from another device. */
export const contentLocked = 'La facture a été envoyée entre-temps : son contenu ne peut plus changer.';

/**
 * What saving the form does: the first problem to show, the change to send, or nothing when nothing moved.
 * `newId` identifies what the page creates: sent twice, it gives one invoice.
 */
export function planInvoiceSave(view: InvoiceView, { newId, label, confirmUnpaid }: { newId: string; label: string; confirmUnpaid: boolean }): { error: InvoiceFieldError } | { job: SaveJob } | null {
  const { base, data, item } = view;
  const issuing = !data.issuedAt;
  const historical = data.historical === 'yes';
  const correcting = issuing && !!data.replacesInvoiceId;
  if (correcting && !confirmUnpaid) return { error: { field: '', message: 'Confirme que tu n’as reçu aucun règlement pour la facture d’origine.' } };
  const mode = issuing ? 'issue' : base.unsent === 'yes' ? 'content' : 'tracking';
  if (mode !== 'tracking') {
    if (historical && !data.sourcePdf) return { error: { field: 'sourcePdf', message: 'Choisis un PDF valide à importer.' } };
    if (historical && data.status === 'Payé' && data.paymentUnconfirmed !== 'yes' && !data.paidAt) return { error: { field: 'paidAt', message: 'Renseigne le jour où l’argent est arrivé.' } };
    const problem = historical ? null : invoiceIssueProblem(data);
    if (problem) return { error: problem };
    const lines = data.items ? parseLines(data.items) : null;
    if (data.items && (!lines || linesTotal(lines) === null)) return { error: { field: 'lines', message: 'Renseigne le nom, une quantité positive et un prix valide pour chaque ligne.' } };
  }
  const moved = (key: string) => (data[key] || '') !== (base[key] || '');
  if (mode === 'tracking' && Object.keys(data).some(key => !trackingFields.includes(key) && moved(key))) return { error: { field: '', message: `${contentLocked} Annule tes modifications.` } };
  const common = { kind: 'invoice' as const, ...(correcting ? { confirmUnpaid } : {}) };
  const shown = (fields: Data): Data => Object.fromEntries(Object.entries(fields).filter(([field]) => field !== 'sourcePdf'));
  if (!item) return { job: { ...common, id: view.id || newId, action: 'create', label, value: '', fields: data, changes: shown(data), lane: 'numbers' } };
  // Only what was changed is sent: the rest keeps the value now in Google Drive. A draft to issue is sent whole, with its proposed values.
  const keys = mode === 'tracking' ? trackingFields : Object.keys({ ...base, ...data });
  const fields = Object.fromEntries(keys.filter(key => mode === 'issue' || moved(key)).map(key => [key, data[key] || '']));
  if (!Object.keys(fields).length) return null;
  return { job: { ...common, id: item.id, action: 'edit', label, value: mode, fields, changes: shown(fields), ...(mode === 'issue' ? { lane: 'numbers' } : {}) } };
}

/** All that the form of a new invoice lets one change, except its number: compared after a creation. */
const contentFields = [
  'items', 'amount', 'issueDate', 'serviceDate', 'dueDate', 'clientId', 'client', 'clientAddress', 'clientAddressSource', 'clientEmail', 'clientWarning', 'clientSiret', 'clientSiren', 'clientVatNumber',
  'purchaseOrder', 'discountTerms', 'latePenalty', 'billingMode', 'language', 'projectId', 'notes',
];

/**
 * A creation whose answer was lost can be corrected and sent again: the server then gives back the invoice it had already
 * created, with the first values. The corrections are kept as a refused edit. An imported original is not covered: its
 * content is locked as soon as it is created.
 */
export function lostCorrections(job: SaveJob, record: RecordItem): SaveFailure | null {
  if (job.action !== 'create' || job.kind !== 'invoice' || job.fields.creditsInvoiceId || record.data.unsent !== 'yes') return null;
  const fields = Object.fromEntries(contentFields.filter(field => field in job.fields && (record.data[field] || '') !== job.fields[field].trim()).map(field => [field, job.fields[field].trim()]));
  if (!Object.keys(fields).length) return null;
  return {
    job: { id: record.id, kind: 'invoice', action: 'edit', label: record.data.invoiceNumber || job.label, value: 'content', fields, changes: fields },
    reason: 'Cette facture était déjà créée avec tes premières valeurs. Vérifie tes corrections, puis enregistre-les.',
  };
}
