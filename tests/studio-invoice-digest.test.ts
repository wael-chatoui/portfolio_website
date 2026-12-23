import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digestFields, digestProblem, invoiceDigest, modifiedAfterSendProblem, withIssuedDigest } from '../src/lib/studio-invoice-digest';

const base = { invoiceNumber: 'INV023', issueDate: '2026-11-02', serviceDate: '2026-11-02', dueDate: '2026-12-02', seller: 'Vendeur EI', sellerAddress: 'Adresse', sellerSiret: '12345678900012', client: 'Client Test', clientAddress: 'Rue 1', clientSiret: '', items: '[{"name":"Jour","description":"","quantity":"2","unitPrice":"70"}]', amount: '140.00', taxRegime: 'franchise', issuedAt: '2026-11-02T10:00:00.000Z', status: 'Non payé', notes: '' };

test('the digest covers exactly the documented fields', () => {
  assert.deepEqual([...digestFields], ['invoiceNumber', 'issueDate', 'serviceDate', 'dueDate', 'seller', 'sellerAddress', 'sellerSiret', 'client', 'clientAddress', 'clientSiret', 'items', 'amount', 'amountBeforeTax', 'vat', 'taxRegime', 'replacesInvoiceNumber']);
  const digest = invoiceDigest(base);
  assert.match(digest, /^[0-9a-f]{64}$/);
  for (const field of digestFields) assert.notEqual(invoiceDigest({ ...base, [field]: (base as Record<string, string>)[field] + '1' }), digest, field);
});
test('status, notes, payment, project and history are not part of it', () => {
  const digest = invoiceDigest(base);
  for (const change of [{ status: 'Payé' }, { notes: 'Une note' }, { paidAt: '2026-12-01' }, { projectId: 'p' }, { sentAt: '2026-11-03' }, { sendHistory: '["2026-11-03"]' }, { reminderHistory: '["2026-12-12"]' }, { pdfFileId: 'x' }, { client: ' Client Test ' }] as Record<string, string>[]) assert.equal(invoiceDigest({ ...base, ...change }), digest, JSON.stringify(change));
  assert.equal(invoiceDigest({ ...base, items: '[ {"name":"Jour", "description":"", "quantity":"2","unitPrice":"70"} ]' }), digest);
});
test('a sent invoice whose digest differs is a problem; others are accepted as they are', () => {
  const sent = withIssuedDigest(base);
  assert.equal(digestProblem(sent), null);
  assert.equal(digestProblem({ ...sent, status: 'Payé', notes: 'ok' }), null);
  assert.equal(digestProblem({ ...sent, amount: '141.00' }), modifiedAfterSendProblem);
  assert.equal(modifiedAfterSendProblem, 'Facture modifiée après son envoi');
  assert.equal(digestProblem(base), null);
  assert.equal(digestProblem({ ...sent, amount: '141.00', unsent: 'yes' }), null);
  assert.equal(digestProblem({ name: 'Brouillon', issuedDigest: 'abc' }), null);
});

test('the payment method is tracking data and does not change the digest', () => {
  assert.equal(invoiceDigest({ amount: '10', paymentMethod: 'Chèque' }), invoiceDigest({ amount: '10' }));
});
