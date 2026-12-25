import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { InvoiceTarget } from '../src/lib/studio-hash';
import { invoiceKey, invoiceLabel, invoiceRevisionPairs, invoiceStage, invoiceView, type InvoiceDraft } from '../src/lib/studio-invoice-page';
import type { RecordItem, SaveFailure, SaveJob } from '../src/lib/studio-save-queue';

const profile = { name: 'Vendeur Test', registeredAddress: '1 rue du Test', siret: '12345678900011', siren: '123456789', iban: 'FR76' };
const record = (id: string, data: Record<string, string>, extra: Partial<RecordItem> = {}): RecordItem => ({ id, kind: 'invoice', data, updated_at: '', base: `base-${id}`, ...extra });
const sent = record('sent', { invoiceNumber: 'INV001', name: 'Mission', client: 'Client', issuedAt: '2026-10-01T10:00:00Z', issueDate: '2026-10-01', dueDate: '2026-10-31', status: 'Non payé', declared: 'yes', amount: '300.00', items: '[{"name":"Mission","description":"","quantity":"1","unitPrice":"300"}]' });
const unsent = record('unsent', { ...sent.data, invoiceNumber: 'INV002', issuedAt: '2026-11-02T10:00:00Z', unsent: 'yes' });
const contact: RecordItem = { id: 'contact', kind: 'contact', data: { name: 'Camille', legalName: 'Client Test SAS', billingAddress: '2 rue du Client' }, updated_at: '', base: 'c' };
const job = (patch: Partial<SaveJob>): SaveJob => ({ id: 'unsent', kind: 'invoice', action: 'edit', label: 'INV002', value: 'content', fields: {}, changes: {}, ...patch });
const open = (id: string): InvoiceTarget => ({ page: 'open', id });
const see = (target: InvoiceTarget, { records = [sent, unsent, contact], failures = [], jobs = [], draft = null, replacements = new Map() }: { records?: RecordItem[]; failures?: SaveFailure[]; jobs?: SaveJob[]; draft?: InvoiceDraft | null; replacements?: Map<string, RecordItem> } = {}) =>
  invoiceView(target, { records, replacements, profile, jobs, failures, draft });

describe('the page of a created invoice', () => {
  test('shows the record, with nothing to save', () => {
    const view = see(open('sent'));
    assert.equal(view.status, 'ready');
    assert.equal(view.data.amount, '300.00');
    assert.equal(view.dirty, false);
  });

  test('keeps what is being typed when the record changes behind it, and follows it for the rest', () => {
    const draft = { key: invoiceKey(open('unsent')), changes: { notes: 'Appeler lundi' } };
    const paid = record('unsent', { ...unsent.data, status: 'Payé', paidAt: '2026-12-01' });
    const view = see(open('unsent'), { records: [paid], draft });
    assert.equal(view.data.notes, 'Appeler lundi');
    assert.equal(view.data.status, 'Payé');
    assert.equal(view.dirty, true);
  });

  test('ignores what was typed on another page', () => {
    const view = see(open('sent'), { draft: { key: invoiceKey(open('unsent')), changes: { amount: '1.00' } } });
    assert.equal(view.data.amount, '300.00');
    assert.equal(view.dirty, false);
  });

  test('typing a value and putting the old one back leaves nothing to save', () => {
    const view = see(open('unsent'), { draft: { key: invoiceKey(open('unsent')), changes: { amount: '300.00', notes: '' } } });
    assert.equal(view.dirty, false);
  });

  test('an unknown id, or the id of something else, is said to be missing', () => {
    assert.equal(see(open('nowhere')).status, 'missing');
    assert.equal(see(open('contact')).status, 'missing');
  });

  test('a file to fix in Google Drive shows its problem and no form', () => {
    assert.equal(see(open('broken'), { records: [record('broken', { invoiceNumber: 'INV009' }, { problem: 'Date illisible.' })] }).status, 'problem');
  });
});

describe('a refused save', () => {
  test('comes back in the form, over the version now in Google Drive', () => {
    const failure = { job: job({ fields: { amount: '450.00' } }), reason: 'La connexion a été coupée.' };
    const view = see(open('unsent'), { failures: [failure] });
    assert.equal(view.base.amount, '300.00');
    assert.equal(view.data.amount, '450.00');
    assert.equal(view.failure, failure);
    // Leaving loses nothing: the notice of the refusal keeps the values.
    assert.equal(view.dirty, false);
  });

  test('is told but never laid over an invoice sent in the meantime, and no longer offered to save', () => {
    const failure = { job: job({ id: 'sent', fields: { amount: '450.00' } }), reason: 'Cette facture a été envoyée.' };
    const view = see(open('sent'), { failures: [failure] });
    assert.equal(view.data.amount, '300.00');
    assert.equal(view.failure, failure);
    assert.equal(view.stuck, true);
    assert.equal(see(open('unsent'), { failures: [{ job: job({ fields: { amount: '450.00' } }), reason: 'x' }] }).stuck, false);
  });

  test('of a payment does not touch the form', () => {
    const view = see(open('sent'), { failures: [{ job: job({ id: 'sent', action: 'payment', value: 'Payé', changes: { status: 'Payé' } }), reason: 'x' }] });
    assert.equal(view.failure, undefined);
    assert.equal(view.data.status, 'Non payé');
  });
});

describe('creating an invoice', () => {
  test('while it is sent to Google Drive, the page only shows it', () => {
    assert.equal(see(open('new'), { records: [record('new', { name: 'Mission' }, { creating: true, base: '' })] }).status, 'creating');
  });

  test('an old draft being issued is not issued twice', () => {
    const draft = record('draft', { name: 'Mission', client: 'Client' });
    assert.equal(see(open('draft'), { records: [draft] }).status, 'ready');
    assert.equal(see(open('draft'), { records: [draft], jobs: [job({ id: 'draft', value: 'issue' })] }).status, 'creating');
  });

  test('refused, it gives the form back with everything typed, under the same id', () => {
    const fields = { client: 'Client', amount: '100.00', sourcePdf: 'JVBERi0' };
    const view = see(open('new'), { failures: [{ job: job({ id: 'new', action: 'create', value: '', fields }), reason: 'Vérifie la date de facture.', field: 'issueDate' }] });
    assert.equal(view.status, 'ready');
    assert.equal(view.id, 'new');
    assert.equal(view.item, undefined);
    assert.deepEqual(view.data, fields);
  });

  test('a new invoice starts from the settings, with the client when it comes from a contact', () => {
    assert.equal(see({ page: 'new' }).data.client, undefined);
    assert.equal(see({ page: 'new', contactId: 'contact' }).data.client, 'Client Test SAS');
    assert.equal(see({ page: 'new', contactId: 'contact' }).dirty, false);
    assert.equal(see({ page: 'new', contactId: 'gone' }).data.client, undefined);
    assert.equal(see({ page: 'import' }).data.historical, 'yes');
  });
});

describe('correcting a sent invoice', () => {
  test('starts from the original', () => {
    const view = see({ page: 'correct', id: 'sent' });
    assert.equal(view.status, 'ready');
    assert.equal(view.data.replacesInvoiceNumber, 'INV001');
    assert.equal(view.data.amount, '300.00');
  });

  test('is refused with its reason, and the invoice to open', () => {
    const paid = record('paid', { ...sent.data, status: 'Payé', paidAt: '2026-10-20' });
    assert.match(see({ page: 'correct', id: 'paid' }, { records: [paid] }).reason || '', /non payée/);
    const correction = record('fix', { ...sent.data, invoiceNumber: 'INV003', replacesInvoiceId: 'sent' });
    const view = see({ page: 'correct', id: 'sent' }, { records: [sent, correction], replacements: new Map([['sent', correction]]) });
    assert.equal(view.status, 'blocked');
    assert.equal(view.linkedId, 'fix');
    assert.equal(see({ page: 'correct', id: 'nowhere' }).status, 'missing');
  });
});

test('the stage follows the payment, declared or not', () => {
  const today = '2026-12-25';
  assert.equal(invoiceStage(unsent.data, today), 'unsent');
  assert.equal(invoiceStage(sent.data, today), 'late');
  assert.equal(invoiceStage({ ...sent.data, dueDate: '2026-12-31' }, today), 'due');
  assert.equal(invoiceStage({ ...sent.data, status: 'Payé' }, today), 'paid');
  assert.equal(invoiceStage({ ...sent.data, status: 'Payé', declared: '' }, today), 'paid');
  assert.equal(invoiceStage({ ...sent.data, paymentUnconfirmed: 'yes', declared: '' }, today), 'unconfirmed');
});

test('a label names the client only when two invoices share a number', () => {
  const twin = record('twin', { invoiceNumber: 'INV001', client: 'Autre' });
  assert.equal(invoiceLabel(sent, [sent, unsent]), 'INV001');
  assert.equal(invoiceLabel(sent, [sent, twin]), 'INV001 (Client)');
});

test('the chain of corrections is found from any of its invoices', () => {
  const first = record('a', { invoiceNumber: 'INV001' });
  const second = record('b', { invoiceNumber: 'INV002', replacesInvoiceId: 'a' });
  const third = record('c', { invoiceNumber: 'INV003', replacesInvoiceId: 'b' });
  const replacements = new Map([['a', second], ['b', third]]);
  for (const id of ['a', 'b', 'c']) {
    assert.deepEqual(invoiceRevisionPairs(id, [first, second, third], replacements).map(pair => [pair.original.invoiceNumber, pair.corrected.invoiceNumber]), [['INV002', 'INV003'], ['INV001', 'INV002']]);
  }
});
