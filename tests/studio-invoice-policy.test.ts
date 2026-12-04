import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dueDateIn30Days, followingInvoiceNumber, invoiceIssueError, invoiceNumberKey, invoicePdfFilename, invoiceTerms } from '../src/lib/studio-invoice-policy';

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

test('impossible dates, past due dates and future issue dates are refused', () => {
  assert.notEqual(invoiceIssueError({...invoice,serviceDate:'2020-02-30'}),null);
  assert.notEqual(invoiceIssueError({...invoice,dueDate:'2020-02-27'}),null);
  assert.notEqual(invoiceIssueError({...invoice,issueDate:'2099-01-01',dueDate:'2099-02-01'}),null);
  assert.equal(invoiceIssueError({...invoice,serviceDate:'2020-02-29'}),null);
});

test('a 30-day due date crosses month, year and leap day boundaries', () => {
  assert.equal(dueDateIn30Days('2026-11-07'), '2026-12-07');
  assert.equal(dueDateIn30Days('2026-12-20'), '2027-01-19');
  assert.equal(dueDateIn30Days('2028-01-30'), '2028-02-29');
  assert.equal(dueDateIn30Days('2026-02-30'), '');
  assert.equal(dueDateIn30Days(''), '');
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
