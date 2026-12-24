import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dueDateAfter, followingInvoiceNumber, invoiceIssueError, invoiceNumberKey, invoicePdfFilename, invoiceTerms, supersededInvoiceIds, invoiceRectificationProblem, invoiceReplacementProblem, invoiceReplacementLinksProblem, invoiceSendDates, invoiceSendUpdate } from '../src/lib/studio-invoice-policy';

const invoice = { ...invoiceTerms, name:'Prestation exemple', seller:'Entreprise Exemple EI',sellerAddress:'1 rue Exemple',sellerSiret:'12345678900012',client:'Société Exemple',clientAddress:'2 rue Exemple',iban:'FR0000000000000000000000000',issueDate:'2020-02-28',serviceDate:'2020-02-28',dueDate:'2020-03-28',amount:'420',items:JSON.stringify([{name:'Mission',description:'',quantity:'2',unitPrice:'210'}]) };

test('number variants cannot reuse an issued number and the next number keeps its format', () => {
  assert.equal(invoiceNumberKey('INV012'), invoiceNumberKey('INV-0012'));
  assert.equal(invoiceNumberKey('inv/12'), invoiceNumberKey('INV-0012'));
  assert.notEqual(invoiceNumberKey('INV2026-012'), invoiceNumberKey('INV2025-012'));
  assert.equal(followingInvoiceNumber('INV-0012'),'INV-0013');
  assert.equal(followingInvoiceNumber('2026/099'),'2026/100');
  assert.equal(followingInvoiceNumber('INV99999999'),null);
});

test('downloaded invoices use the number alone with a three-digit minimum for INV', () => {
  assert.equal(invoicePdfFilename('INV012'), 'INV012.pdf');
  assert.equal(invoicePdfFilename('INV-0012'), 'INV012.pdf');
  assert.equal(invoicePdfFilename('inv/7'), 'INV007.pdf');
  assert.equal(invoicePdfFilename('INV-1234'), 'INV1234.pdf');
  assert.equal(invoicePdfFilename('F-2026/007'), 'F-2026-007.pdf');
});

test('a service invoice needs identified parties, dates and payment conditions before creation', () => {
  assert.equal(invoiceIssueError(invoice),null);
  for (const key of ['sellerAddress','sellerSiret','clientAddress','issueDate','serviceDate','dueDate','iban','latePenalty']) assert.notEqual(invoiceIssueError({...invoice,[key]:''}),null,key);
  assert.notEqual(invoiceIssueError({...invoice,seller:'Entreprise Exemple'}),null);
  assert.notEqual(invoiceIssueError({...invoice,vat:'20'}),null);
});

test('a due date beyond the legal ceiling of 60 days is refused, except the one a correction inherits', () => {
  assert.equal(invoiceIssueError({ ...invoice, dueDate: dueDateAfter(invoice.issueDate, 60) }), null);
  assert.match(invoiceIssueError({ ...invoice, dueDate: dueDateAfter(invoice.issueDate, 61) })!, /60 jours.*L441-10/);
  const correction = { ...invoice, issueDate: '2020-03-10', replacesInvoiceId: '11111111-1111-4111-8111-111111111111', replacesInvoiceDate: '2020-01-01', replacesInvoiceDueDate: '2020-05-20', dueDate: '2020-05-20' };
  assert.equal(invoiceIssueError(correction), null);
  assert.match(invoiceIssueError({ ...correction, dueDate: '2020-05-21' })!, /60 jours/);
});

test('impossible dates, past due dates and future issue dates are refused', () => {
  assert.notEqual(invoiceIssueError({...invoice,serviceDate:'2020-02-30'}),null);
  assert.notEqual(invoiceIssueError({...invoice,dueDate:'2020-02-27'}),null);
  assert.notEqual(invoiceIssueError({...invoice,issueDate:'2099-01-01',dueDate:'2099-02-01'}),null);
  assert.equal(invoiceIssueError({...invoice,serviceDate:'2020-02-29'}),null);
});

test('a 30-day due date crosses month, year and leap day boundaries', () => {
  assert.equal(dueDateAfter('2026-11-07', 30), '2026-12-07');
  assert.equal(dueDateAfter('2026-12-20', 30), '2027-01-19');
  assert.equal(dueDateAfter('2028-01-30', 30), '2028-02-29');
  assert.equal(dueDateAfter('2026-02-30', 30), '');
  assert.equal(dueDateAfter('', 30), '');
});

test('only the latest created invoice, never sent nor paid and carrying the highest number, can be deleted', async () => {
  const { deletableInvoiceId } = await import('../src/lib/studio-invoice-policy');
  const inv = (id: string, number: string, issuedAt: string, extra: Record<string, string> = {}) => ({ id, data: { invoiceNumber: number, issuedAt, status: 'Non payé', ...extra } });
  const older = inv('a', 'INV014', '2026-11-01T10:00:00Z', { sentAt: '2026-11-01' });
  assert.equal(deletableInvoiceId([older, inv('b', 'INV015', '2026-11-20T10:00:00Z')]), 'b');
  assert.equal(deletableInvoiceId([older, inv('b', 'INV015', '2026-11-20T10:00:00Z', { unsent: 'yes' })]), 'b');
  assert.equal(deletableInvoiceId([older, inv('b', 'INV015', '2026-11-20T10:00:00Z', { sentAt: '2026-11-21' })]), null);
  assert.equal(deletableInvoiceId([older, inv('b', 'INV015', '2026-11-20T10:00:00Z', { status: 'Payé' })]), null);
  assert.equal(deletableInvoiceId([older, inv('b', 'INV015', '2026-11-20T10:00:00Z'), inv('h', 'INV016', '2026-11-25T10:00:00Z', { historical: 'yes' })]), null);
  assert.equal(deletableInvoiceId([inv('h', 'INV016', '2026-11-25T10:00:00Z', { historical: 'yes' })]), null);
  assert.equal(deletableInvoiceId([]), null);
});

test('deleting the last invoice rewinds the numbering so the next invoice reuses its number', async () => {
  const { rewoundSequence } = await import('../src/lib/studio-invoice-policy');
  assert.deepEqual(rewoundSequence({ name: 'X', invoiceSequence: '15', invoiceLastNumber: 'INV015' }, 'INV015'), { name: 'X', invoiceSequence: '14', invoiceLastNumber: 'INV014' });
  assert.deepEqual(rewoundSequence({ invoiceSequence: '15', invoiceLastNumber: '' }, 'INV015'), { invoiceSequence: '14', invoiceLastNumber: 'INV014' });
  assert.deepEqual(rewoundSequence({ invoiceSequence: '15', invoiceLastNumber: 'F-2026-007' }, 'INV015'), { invoiceSequence: '14', invoiceLastNumber: 'F-2026-007' });
  assert.deepEqual(rewoundSequence({ invoiceSequence: '0', invoiceLastNumber: 'F-009' }, 'F-009'), { invoiceSequence: '0', invoiceLastNumber: 'F-008' });
});

const original = { ...invoice, issuedAt: '2020-03-01T10:00:00Z', invoiceNumber: 'INV001', status: 'Non payé', dueDate: '2020-03-28' };
const rectified = { ...invoice, issuedAt: '2020-04-01T10:00:00Z', issueDate: '2020-04-01', invoiceNumber: 'INV002', status: 'Non payé', replacesInvoiceId: 'original', replacesInvoiceNumber: 'INV001', replacesInvoiceDate: '2020-02-28', replacesInvoiceDueDate: '2020-03-28' };

test('only an issued, sent and explicitly unpaid original can be rectified', () => {
  assert.equal(invoiceRectificationProblem(original), null);
  for (const extra of [{ issuedAt: '' }, { unsent: 'yes' }, { status: 'Payé' }, { status: 'Encaissé' }, { status: '' }, { paidAt: '2020-03-01' }, { paymentUnconfirmed: 'yes' }, { vat: '20' }, { invoiceNumber: '?' }, { issueDate: '2020-02-30' }] as Record<string, string>[]) {
    assert.ok(invoiceRectificationProblem({ ...original, ...extra }), JSON.stringify(extra));
  }
  assert.ok(invoiceReplacementProblem(original, { ...rectified, issueDate: '2020-01-01' }));
});

test('only the exact original deadline can precede the rectificative issue date', () => {
  assert.equal(invoiceIssueError(rectified), null);
  assert.ok(invoiceIssueError({ ...rectified, dueDate: '2020-03-27' }));
  assert.ok(invoiceIssueError({ ...rectified, replacesInvoiceDueDate: '' }));
  assert.ok(invoiceIssueError({ ...rectified, replacesInvoiceId: '' }));
  assert.ok(invoiceIssueError({ ...rectified, replacesInvoiceDate: '2020-04-02' }));
});

test('replacement links are derived and disappear automatically when the child is removed', () => {
  const rows = [{ id: 'original', kind: 'invoice', data: original }, { id: 'child', kind: 'invoice', data: rectified }];
  assert.deepEqual([...supersededInvoiceIds(rows)], ['original']);
  assert.deepEqual([...supersededInvoiceIds(rows.slice(0, 1))], []);
  assert.deepEqual([...supersededInvoiceIds([{ ...rows[1], data: { ...rectified, issuedAt: '' } }, rows[0]])], []);
  assert.equal(invoiceReplacementLinksProblem(rows), null);
  for (const extra of [{ replacesInvoiceId: 'missing' }, { replacesInvoiceNumber: 'INV009' }, { replacesInvoiceDate: '2020-02-29' }, { replacesInvoiceDueDate: '' }, { invoiceNumber: 'INV001' }, { historical: 'yes' }] as Record<string, string>[]) {
    assert.ok(invoiceReplacementLinksProblem([rows[0], { ...rows[1], data: { ...rectified, ...extra } }]), JSON.stringify(extra));
  }
  assert.ok(invoiceReplacementLinksProblem([...rows, { ...rows[1], id: 'another' }]));
  assert.ok(invoiceReplacementLinksProblem([{ ...rows[0], data: { ...original, paidAt: '2020-03-01' } }, rows[1]]));
  assert.equal(invoiceReplacementLinksProblem([{ ...rows[0], data: { ...original, dueDate: '2020-02-30' } }, { ...rows[1], data: { ...rectified, replacesInvoiceDueDate: '', dueDate: '2020-04-30' } }]), null);
});

test('send history merges unique real dates without changing the historical sentAt stamp', () => {
  const data = { ...original, sentAt: '2020-03-03', sendHistory: '["2020-03-05","2020-03-01","2020-03-05","2020-02-30"]' };
  assert.deepEqual(invoiceSendDates(data), ['2020-03-01', '2020-03-03', '2020-03-05']);
  const updated = invoiceSendUpdate(data, '2020-03-02', '2020-04-01').data!;
  assert.equal(updated.sentAt, '2020-03-03');
  assert.equal(updated.status, original.status);
  assert.equal(updated.amount, original.amount);
  assert.deepEqual(invoiceSendUpdate(updated, '2020-03-02', '2020-04-01').data, updated);
  const first = invoiceSendUpdate({ ...original, unsent: 'yes', paymentUnconfirmed: 'yes', paidAt: '2020-03-01' }, '2020-03-02', '2020-04-01').data!;
  assert.equal(first.unsent, '');
  assert.equal(first.sentAt, '2020-03-02');
  assert.equal(first.paymentUnconfirmed, 'yes');
  assert.equal(first.paidAt, '2020-03-01');
  const legacy = invoiceSendUpdate(original, '2020-03-02', '2020-04-01').data!;
  assert.equal(legacy.sentAt, '');
  assert.deepEqual(invoiceSendDates(legacy), ['2020-03-02']);
});

test('send dates reject impossible, pre-invoice, future and post-replacement dates', () => {
  for (const day of ['2020-02-30', '2020-02-27', '2020-04-02', '03/03/2020', '', null]) assert.ok(invoiceSendUpdate(original, day, '2020-04-01').error);
  assert.ok(invoiceSendUpdate({ ...original, issuedAt: '' }, '2020-03-01', '2020-04-01').error);
  assert.ok(invoiceSendUpdate(original, '2020-03-03', '2020-04-01', '2020-03-02').error);
  assert.ok(invoiceSendUpdate(original, '2020-03-02', '2020-04-01', '2020-03-02').data);
});
