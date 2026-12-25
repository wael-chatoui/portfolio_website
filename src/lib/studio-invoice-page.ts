import { copyClientToInvoice } from './studio-billing';
import { collectionState } from './studio-collection';
import { creditProblem } from './studio-credit';
import { routeHash, type InvoiceTarget } from './studio-hash';
import { invoiceRectificationProblem } from './studio-invoice-policy';
import { editableInvoice, newImportedInvoice, newInvoice, newRectifyingInvoice, type BillingProfile } from './studio-profile';
import type { RecordItem, SaveFailure, SaveJob } from './studio-save-queue';

// What the page of one invoice shows. Nothing is copied when the page opens: it is worked out again from the records
// at every render, and what is being typed is a layer above them. So a save, a refusal or a fresh reading of Google
// Drive can neither leave an old amount or state on screen, nor erase what is being typed. Pure, safe for client code.

type Data = Record<string, string>;

/** What is typed on one page and not saved yet. `customDueDate` is the due date typed by hand, given back when « Date personnalisée » is chosen again. */
export type InvoiceDraft = { key: string; changes: Data; customDueDate?: string; confirmUnpaid?: boolean };

export type InvoiceView = {
  /** Identity of the page: a draft typed for another one is never shown here. */
  key: string;
  /** `creating`: sent to Google Drive, not created yet. `blocked`: this invoice cannot be corrected. `problem`: the file must be fixed in Google Drive. */
  status: 'ready' | 'creating' | 'blocked' | 'problem' | 'missing';
  /** The id of the record, or the one that a refused creation will use again. */
  id?: string;
  item?: RecordItem;
  /** The paid invoice on which a credit note is being made. */
  original?: RecordItem;
  /** What is saved or being saved, or the starting values of a new invoice. */
  base: Data;
  /** `base` with the values of a refused save on top. */
  held: Data;
  /** What the form shows: `held` with what is being typed on top. */
  data: Data;
  /** True when something typed would be lost by leaving. A refused save is not: its notice keeps it. */
  dirty: boolean;
  failure?: SaveFailure;
  /** The refused change can no longer be saved: the invoice was sent in the meantime, and its content is locked. */
  stuck?: boolean;
  /** Why there is no form, and the invoice to open instead. */
  reason?: string;
  linkedId?: string;
};

type Sources = {
  records: RecordItem[];
  /** The correction of each corrected invoice, by id of the original. */
  replacements: ReadonlyMap<string, RecordItem>;
  profile: BillingProfile | null;
  jobs: SaveJob[];
  failures: SaveFailure[];
  draft: InvoiceDraft | null;
};

export const invoiceKey = (target: InvoiceTarget): string => routeHash({ section: 'invoice', filter: 'all', invoice: target });

export function invoiceView(target: InvoiceTarget, { records, replacements, profile, jobs, failures, draft }: Sources): InvoiceView {
  const key = invoiceKey(target);
  const typed = draft?.key === key ? draft.changes : {};
  const view = (status: InvoiceView['status'], base: Data, rest: Partial<InvoiceView> = {}, refused: Data = {}): InvoiceView => {
    const held = { ...base, ...refused };
    return { key, status, base, held, data: { ...held, ...typed }, dirty: Object.keys(typed).some(field => (typed[field] || '') !== (held[field] || '')), ...rest };
  };
  const invoice = (id: string) => records.find(record => record.id === id && record.kind === 'invoice');

  if (target.page === 'import') return view('ready', newImportedInvoice(profile));
  if (target.page === 'new') {
    const contact = records.find(record => record.id === target.contactId && record.kind === 'contact' && !record.problem && !record.creating);
    return view('ready', contact ? copyClientToInvoice(newInvoice(profile), contact) : newInvoice(profile));
  }
  const { id } = target;
  const item = invoice(id);
  if (target.page === 'correct') {
    if (!item) return view('missing', {}, { id });
    const replacement = replacements.get(id);
    if (replacement) return view('blocked', {}, { reason: `La facture ${item.data.invoiceNumber} a déjà une rectificative, ${replacement.data.invoiceNumber}.`, linkedId: replacement.id });
    const reason = item.problem || invoiceRectificationProblem(item.data);
    return reason ? view('blocked', {}, { reason, linkedId: id }) : view('ready', newRectifyingInvoice(id, item.data, profile));
  }
  const credit = (original: RecordItem | undefined, rest: Partial<InvoiceView> = {}): InvoiceView => {
    const reason = creditProblem(original, records);
    return !original ? view('missing', {}, { id }) : reason && !rest.failure ? view('blocked', {}, { reason, linkedId: original.id, original }) : view('ready', { creditsInvoiceId: original.id }, { ...rest, original });
  };
  if (target.page === 'credit') return credit(item);
  if (!item) {
    // A refused creation has no record: the form comes back with everything that was typed.
    const failure = failures.find(({ job }) => job.id === id && job.kind === 'invoice' && job.action === 'create');
    if (failure?.job.fields.creditsInvoiceId) return credit(invoice(failure.job.fields.creditsInvoiceId), { id, failure });
    return failure ? view('ready', failure.job.fields, { id, failure }) : view('missing', {}, { id });
  }
  if (item.problem) return view('problem', item.data, { id, item });
  if (item.creating) return view('creating', item.data, { id, item });
  const base = editableInvoice(item.data, profile);
  if (!item.data.issuedAt && jobs.some(job => job.id === id && job.action === 'edit' && job.value === 'issue')) return view('creating', base, { id, item });
  const failure = failures.find(({ job }) => job.id === id && job.action === 'edit');
  // A refused change to a content that is now locked is told, but not laid over what was sent.
  const stuck = failure?.job.value === 'content' && item.data.unsent !== 'yes';
  return view('ready', base, { id, item, failure, stuck }, failure && !stuck ? failure.job.fields : {});
}

/** Where an issued invoice stands, declared or not. `collectionState` answers « fictive » before looking at the payment. */
export type InvoiceStage = 'unsent' | 'due' | 'late' | 'paid' | 'unconfirmed' | 'settled';
export function invoiceStage(data: Data, today: string): InvoiceStage {
  const state = collectionState({ ...data, declared: 'yes' }, today);
  return state === null || state === 'fictive' || state === 'credit' ? 'unsent' : state;
}

/** The invoice number, with the client when two invoices carry the same number. */
export function invoiceLabel(item: Pick<RecordItem, 'id' | 'data'>, records: RecordItem[]): string {
  const number = item.data.invoiceNumber || item.data.name;
  const shared = records.some(record => record.id !== item.id && record.kind === 'invoice' && record.data.invoiceNumber === number);
  return shared && item.data.client ? `${number} (${item.data.client})` : number;
}

/** Every correction in the chain an invoice belongs to, the latest first. */
export function invoiceRevisionPairs(id: string, records: RecordItem[], replacements: ReadonlyMap<string, RecordItem>): { original: Data; corrected: Data }[] {
  const pairs: { original: Data; corrected: Data }[] = [];
  const visited = new Set([id]);
  let latest = id;
  for (let next = replacements.get(latest); next && !visited.has(next.id); next = replacements.get(latest)) {
    latest = next.id;
    visited.add(latest);
  }
  visited.clear();
  let corrected = records.find(item => item.id === latest);
  while (corrected?.data.replacesInvoiceId && !visited.has(corrected.id)) {
    const originalId = corrected.data.replacesInvoiceId;
    const original = records.find(item => item.id === originalId);
    if (!original) break;
    pairs.push({ original: original.data, corrected: corrected.data });
    visited.add(corrected.id);
    corrected = original;
  }
  return pairs;
}
