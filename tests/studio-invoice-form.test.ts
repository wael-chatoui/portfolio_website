import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { lostCorrections, planInvoiceSave, typeClient, typeField, typeFields, typeLines } from '../src/lib/studio-invoice-form';
import type { InvoiceTarget } from '../src/lib/studio-hash';
import { invoiceView, type InvoiceDraft, type InvoiceView } from '../src/lib/studio-invoice-page';
import type { RecordItem, SaveFailure, SaveJob } from '../src/lib/studio-save-queue';

const profile = { name: 'Vendeur Test', registeredAddress: '1 rue du Test', siret: '12345678900011', siren: '123456789', iban: 'FR7630006000011234567890189' };
const contact = { id: 'contact', data: { legalName: 'Client Test SAS', billingAddress: '2 rue du Client' } };
const options = { newId: 'id-1', label: 'INV', confirmUnpaid: false };
const see = (target: InvoiceTarget, records: RecordItem[] = [], draft: InvoiceDraft | null = null, failures: SaveFailure[] = []): InvoiceView =>
  invoiceView(target, { records, replacements: new Map(), profile, jobs: [], failures, draft });
/** Types in a page the way the screen does: each change starts from the one before. */
function fill(target: InvoiceTarget, records: RecordItem[], changes: ((draft: InvoiceDraft | null, view: InvoiceView) => InvoiceDraft)[]): InvoiceView {
  const view = see(target, records);
  return see(target, records, changes.reduce<InvoiceDraft | null>((draft, change) => change(draft, view), null));
}
const field = (key: string, value: string) => (draft: InvoiceDraft | null, view: InvoiceView) => typeField(draft, view, key, value, 30);
const line = { name: 'Site', description: '', quantity: '2', unitPrice: '150,50' };
const complete = [
  (draft: InvoiceDraft | null, view: InvoiceView) => typeClient(draft, view, contact),
  (draft: InvoiceDraft | null, view: InvoiceView) => typeLines(draft, view, [line]),
  field('issueDate', '2026-11-02'), field('serviceDate', '2026-10-30'),
];
const issued = (patch: Record<string, string> = {}): RecordItem => {
  const data = fill({ page: 'new' }, [], complete).data;
  return { id: 'i', kind: 'invoice', base: 'b', updated_at: '', data: { ...data, invoiceNumber: 'INV001', issuedAt: '2026-11-02T10:00:00Z', unsent: 'yes', ...patch } };
};
const job = (result: ReturnType<typeof planInvoiceSave>): SaveJob => { assert.ok(result && 'job' in result, JSON.stringify(result)); return result.job; };
const error = (result: ReturnType<typeof planInvoiceSave>) => { assert.ok(result && 'error' in result); return result.error; };

describe('typing in the form', () => {
  test('the default due date follows the invoice date, a date typed by hand does not', () => {
    assert.equal(fill({ page: 'new' }, [], [field('issueDate', '2026-11-02')]).data.dueDate, '2026-12-02');
    assert.equal(fill({ page: 'new' }, [], [field('dueDateMode', 'custom'), field('dueDate', '2026-11-20'), field('issueDate', '2026-11-05')]).data.dueDate, '2026-11-20');
  });

  test('the date typed by hand comes back when it is chosen again', () => {
    const view = fill({ page: 'new' }, [], [field('issueDate', '2026-11-02'), field('dueDateMode', 'custom'), field('dueDate', '2026-11-20'), field('dueDateMode', 'default'), field('dueDateMode', 'custom')]);
    assert.equal(view.data.dueDate, '2026-11-20');
  });

  test('lines give the name and the amount of the invoice', () => {
    const { data } = fill({ page: 'new' }, [], [(draft, view) => typeLines(draft, view, [line, { ...line, name: 'Suivi', quantity: '1', unitPrice: '99' }])]);
    assert.equal(data.name, 'Site');
    assert.equal(data.amount, '400.00');
    assert.equal(fill({ page: 'new' }, [], [(draft, view) => typeLines(draft, view, [{ ...line, unitPrice: '' }])]).data.amount, '');
  });

  test('a contact fills the client, and typing the address by hand is remembered', () => {
    const view = fill({ page: 'new' }, [], [(draft, current) => typeClient(draft, current, contact), field('clientAddress', '3 rue Neuve')]);
    assert.equal(view.data.client, 'Client Test SAS');
    assert.equal(view.data.clientAddressSource, 'manual');
    assert.equal(fill({ page: 'new' }, [], [(draft, current) => typeClient(draft, current, contact), (draft, current) => typeClient(draft, current, undefined)]).data.clientId, '');
  });

  test('a number can be cleared: it does not come back as it is erased', () => {
    const view = fill({ page: 'new' }, [], [field('invoiceNumber', 'INV0'), field('invoiceNumber', '')]);
    assert.equal(view.data.invoiceNumber, '');
  });

  test('the payment of an imported invoice asks for its day', () => {
    const paid = fill({ page: 'import' }, [], [field('status', 'Payé')]);
    assert.equal(paid.data.paidAt, '', 'today would count an old invoice in the current period');
    const typed = (...steps: Parameters<typeof fill>[2]) => planInvoiceSave(fill({ page: 'import' }, [], [field('sourcePdf', 'JVBERi0'), field('status', 'Payé'), ...steps]), options);
    assert.equal(error(typed()).field, 'paidAt');
    assert.equal(job(typed(field('paidAt', '2026-02-10'))).fields.paidAt, '2026-02-10');
    assert.equal(paid.data.paymentUnconfirmed, '');
    assert.equal(fill({ page: 'import' }, [], [field('status', 'Payé'), field('status', 'Non payé')]).data.paidAt, '');
  });

  test('two changes made at the same moment are both kept', () => {
    const view = see({ page: 'new' });
    const draft = typeField(typeField(null, view, 'purchaseOrder', 'BC-1', 30), view, 'notes', 'Note', 30);
    assert.deepEqual([draft.changes.purchaseOrder, draft.changes.notes], ['BC-1', 'Note']);
  });
});

describe('saving a new invoice', () => {
  test('says the first thing that is missing and sends nothing', () => {
    assert.equal(error(planInvoiceSave(see({ page: 'new' }), options)).field, 'client');
    assert.equal(error(planInvoiceSave(fill({ page: 'new' }, [], complete.slice(0, 1)), options)).field, 'serviceDate');
    assert.equal(error(planInvoiceSave(see({ page: 'import' }), options)).field, 'sourcePdf');
  });

  test('creates it under the id given by the page: sent twice, it is the same invoice', () => {
    const view = fill({ page: 'new' }, [], complete);
    const [first, second] = [job(planInvoiceSave(view, options)), job(planInvoiceSave(view, options))];
    assert.equal(first.action, 'create');
    assert.equal(first.id, 'id-1');
    assert.equal(second.id, first.id);
    assert.equal(first.lane, 'numbers');
    assert.equal(first.fields.amount, '301.00');
    assert.equal(first.confirmUnpaid, undefined);
  });

  test('the PDF of an import is sent but never shown in the list', () => {
    const view = fill({ page: 'import' }, [], [(draft, current) => typeFields(draft, current, { sourcePdf: 'JVBERi0', sourceName: 'INV001.pdf' }), (draft, current) => typeLines(draft, current, [line])]);
    const sentJob = job(planInvoiceSave(view, options));
    assert.equal(sentJob.fields.sourcePdf, 'JVBERi0');
    assert.equal('sourcePdf' in sentJob.changes, false);
  });

  test('refused, then corrected, it keeps its id', () => {
    const fields = job(planInvoiceSave(fill({ page: 'new' }, [], complete), options)).fields;
    const failure = { job: { ...job(planInvoiceSave(fill({ page: 'new' }, [], complete), options)), id: 'first-id', fields }, reason: 'x' };
    const view = see({ page: 'open', id: 'first-id' }, [], null, [failure]);
    const again = see({ page: 'open', id: 'first-id' }, [], typeField(null, view, 'purchaseOrder', 'BC-2', 30), [failure]);
    const next = job(planInvoiceSave(again, { ...options, newId: 'other-id' }));
    assert.equal(next.id, 'first-id');
    assert.equal(next.fields.purchaseOrder, 'BC-2');
  });

  test('a correction needs the confirmation that nothing was paid', () => {
    const original = issued({ unsent: '', status: 'Non payé' });
    const view = see({ page: 'correct', id: 'i' }, [original], typeField(null, see({ page: 'correct', id: 'i' }, [original]), 'issueDate', '2026-11-10', 30));
    assert.match(error(planInvoiceSave(view, options)).message, /aucun règlement/);
    const correction = job(planInvoiceSave(view, { ...options, confirmUnpaid: true }));
    assert.equal(correction.confirmUnpaid, true);
    assert.equal(correction.fields.replacesInvoiceId, 'i');
  });
});

describe('saving a created invoice', () => {
  test('sends only what was changed, and nothing when nothing moved', () => {
    const record = issued();
    assert.equal(planInvoiceSave(see({ page: 'open', id: 'i' }, [record]), options), null);
    const edit = job(planInvoiceSave(fill({ page: 'open', id: 'i' }, [record], [field('purchaseOrder', 'BC-1')]), options));
    assert.deepEqual([edit.action, edit.value, edit.fields], ['edit', 'content', { purchaseOrder: 'BC-1' }]);
    assert.equal(edit.lane, undefined);
  });

  test('refuses an unsent invoice that became incomplete', () => {
    const view = fill({ page: 'open', id: 'i' }, [issued()], [(draft, current) => typeLines(draft, current, [{ ...line, unitPrice: '' }])]);
    assert.equal(error(planInvoiceSave(view, options)).field, 'lines');
  });

  test('once sent, only the links and the language can go', () => {
    const edit = job(planInvoiceSave(fill({ page: 'open', id: 'i' }, [issued({ unsent: '' })], [field('projectId', 'p-1')]), options));
    assert.deepEqual([edit.value, edit.fields], ['tracking', { projectId: 'p-1' }]);
  });

  test('a change typed before it was sent from elsewhere is refused aloud, never dropped', () => {
    const view = fill({ page: 'open', id: 'i' }, [issued({ unsent: '' })], [field('projectId', 'p-1'), (draft, current) => typeLines(draft, current, [{ ...line, unitPrice: '900' }])]);
    assert.match(error(planInvoiceSave(view, options)).message, /envoyée entre-temps/);
  });

  test('an old draft is issued whole, one number at a time', () => {
    const draft = issued({ issuedAt: '', invoiceNumber: '', unsent: '' });
    const issue = job(planInvoiceSave(see({ page: 'open', id: 'i' }, [draft]), options));
    assert.deepEqual([issue.value, issue.lane], ['issue', 'numbers']);
    assert.equal(issue.fields.client, 'Client Test SAS');
  });

  test('a refused change goes again with the next one', () => {
    const failure: SaveFailure = { job: { id: 'i', kind: 'invoice', action: 'edit', label: 'INV001', value: 'content', fields: { purchaseOrder: 'BC-1' }, changes: {} }, reason: 'x' };
    const view = see({ page: 'open', id: 'i' }, [issued()], null, [failure]);
    const both = see({ page: 'open', id: 'i' }, [issued()], typeField(null, view, 'notes', 'Note', 30), [failure]);
    assert.deepEqual(job(planInvoiceSave(both, options)).fields, { purchaseOrder: 'BC-1', notes: 'Note' });
  });
});

describe('a creation whose answer was lost', () => {
  const create = job(planInvoiceSave(fill({ page: 'new' }, [], complete), options));
  const saved = { ...issued(), id: 'id-1' };

  test('changes nothing when the first values are the ones asked for', () => assert.equal(lostCorrections(create, saved), null));

  test('keeps the corrections typed since, instead of dropping them', () => {
    const corrected = { ...create, fields: { ...create.fields, amount: '500.00', items: JSON.stringify([{ ...line, unitPrice: '250' }]) } };
    const failure = lostCorrections(corrected, saved);
    assert.deepEqual(Object.keys(failure?.job.fields || {}).sort(), ['amount', 'items']);
    assert.equal(see({ page: 'open', id: 'id-1' }, [saved], null, failure ? [failure] : []).data.amount, '500.00');
  });

  test('another client chosen since comes with his whole record, not only his name', () => {
    const other = { id: 'other', data: { legalName: 'Autre SARL', registeredAddress: '5 rue Autre', vatNumber: 'FR00' } };
    const view = see({ page: 'open', id: 'id-1' }, [], null, [{ job: create, reason: 'x' }]);
    const again = see({ page: 'open', id: 'id-1' }, [], typeClient(null, view, other), [{ job: create, reason: 'x' }]);
    const kept = lostCorrections(job(planInvoiceSave(again, options)), saved)?.job.fields;
    assert.deepEqual([kept?.clientId, kept?.client, kept?.clientAddressSource, kept?.clientVatNumber], ['other', 'Autre SARL', 'registered', 'FR00']);
  });

  test('does not touch an invoice that can no longer be edited', () => {
    assert.equal(lostCorrections({ ...create, fields: { ...create.fields, amount: '500.00' } }, { ...saved, data: { ...saved.data, unsent: '' } }), null);
  });
});
