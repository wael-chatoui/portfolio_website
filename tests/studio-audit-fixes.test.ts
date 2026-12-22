import test from 'node:test';
import assert from 'node:assert/strict';
import { newInvoice, newRectifyingInvoice } from '../src/lib/studio-profile';
import { lineTotal, normalizeAmount } from '../src/lib/studio-invoice-lines';
import { clean } from '../src/lib/studio';
import { alreadySaved, saveRequest, type RecordItem, type SaveJob } from '../src/lib/studio-save-queue';

test('a new invoice starts ticked « À déclarer », so it is chased and counted', () => {
  assert.equal(newInvoice(null).declared, 'yes');
});

test('a correction keeps the project and the declaration of the original', () => {
  const original = { invoiceNumber: 'INV012', issueDate: '2026-11-16', dueDate: '2026-12-16', projectId: 'p-1', declared: 'yes', name: 'Écran', amount: '2400.00' };
  assert.equal(newRectifyingInvoice('o', original, null).projectId, 'p-1');
  assert.equal(newRectifyingInvoice('o', original, null).declared, 'yes');
  assert.equal(newRectifyingInvoice('o', { ...original, declared: '' }, null).declared, '');
});

test('amounts typed with spaces or the euro sign are read', () => {
  assert.equal(normalizeAmount('1 500'), '1500');
  assert.equal(normalizeAmount('12.50 €'), '12.50');
  assert.equal(normalizeAmount('1\u202f400,00'), '1400,00');
  assert.equal(lineTotal({ name: 'Mission', description: '', quantity: '2,5', unitPrice: '1 400' }), 350000);
  assert.equal(clean('expense', { name: 'Train', amount: '1 500,50 €' })?.amount, '1500,50');
  assert.equal(clean('expense', { name: 'Train', amount: 'abc' }), null);
});

test('a payment marked from the list sends its day', () => {
  const record = { id: 'i', kind: 'invoice', base: 'b', data: { name: 'Facture', status: 'Non payé', issuedAt: 'x' } } as unknown as RecordItem;
  const job = { id: 'i', kind: 'invoice', action: 'payment', value: 'Payé', label: 'INV008', fields: { paidAt: '2026-10-02' }, changes: {} } as SaveJob;
  assert.deepEqual(saveRequest(job, record)?.body.data, { name: 'Facture', status: 'Payé', paidAt: '2026-10-02' });
  const saved = { ...record, data: { ...record.data, status: 'Payé', paidAt: '2026-12-19' } } as RecordItem;
  assert.equal(alreadySaved(saved, job), false);
  assert.equal(alreadySaved({ ...saved, data: { ...saved.data, paidAt: '2026-10-02' } } as RecordItem, job), true);
});
