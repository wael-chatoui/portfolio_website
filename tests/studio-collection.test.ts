import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectionState, collectionSummary, daysLate, declarableRevenue, nextPaidAt, paymentToConfirm, periodBounds, potentialRevenue, proposedPaidAt } from '../src/lib/studio-collection';

const invoice = (data: Record<string, string>) => ({ kind: 'invoice', data: { issuedAt: '2026-01-01T00:00:00Z', ...data } });
const today = '2026-11-30';

test('only real invoices (Déclaré) are chased; unchecked ones are fictive', () => {
  assert.equal(collectionState({ status: 'Non payé', dueDate: '2026-11-01' }, today), null);
  assert.equal(collectionState(invoice({ status: 'Non payé', dueDate: '2026-11-01' }).data, today), 'fictive');
  assert.equal(collectionState(invoice({ declared: 'yes', status: 'Non payé', dueDate: '2026-11-29' }).data, today), 'late');
  assert.equal(collectionState(invoice({ declared: 'yes', status: 'Non payé', dueDate: today }).data, today), 'due');
  assert.equal(collectionState(invoice({ declared: 'yes', status: 'Encaissé' }).data, today), 'paid');
  assert.equal(collectionState(invoice({ declared: 'yes', status: 'Payé', paymentUnconfirmed: 'yes' }).data, today), 'unconfirmed');
});

test('collection summary sums amounts to collect and late amounts, ignoring fictive invoices and drafts', () => {
  const records: { kind: string; data: Record<string, string> }[] = [
    invoice({ declared: 'yes', status: 'Non payé', amount: '1125', dueDate: '2026-12-30' }),
    invoice({ declared: 'yes', status: 'Non payé', amount: '270,50', dueDate: '2026-11-01' }),
    invoice({ status: 'Non payé', amount: '5000', dueDate: '2026-10-01' }),
    invoice({ declared: 'yes', status: 'Payé', amount: '900' }),
    invoice({ declared: 'yes', status: 'Payé', paymentUnconfirmed: 'yes', amount: '300' }),
    { kind: 'invoice', data: { declared: 'yes', status: 'Non payé', amount: '700', dueDate: '2026-01-01' } },
    { kind: 'expense', data: { status: 'À payer', amount: '20' } },
  ];
  assert.deepEqual(collectionSummary(records, today), { toCollect: 139550, toCollectCount: 2, late: 27050, lateCount: 1, unconfirmedCount: 1, unsent: 0, unsentCount: 0 });
});

test('a payment to confirm is asked for even out of the declaration, and its day is never made up', () => {
  const asked = invoice({ status: 'Non payé', paymentUnconfirmed: 'yes', amount: '300' });
  assert.equal(paymentToConfirm(asked.data), true);
  assert.equal(paymentToConfirm({ paymentUnconfirmed: 'yes' }), false);
  assert.equal(collectionSummary([asked], today).unconfirmedCount, 1);
  assert.equal(proposedPaidAt(asked.data, today), '');
  assert.equal(proposedPaidAt({ ...asked.data, paidAt: '2026-02-01' }, today), '2026-02-01');
  assert.equal(proposedPaidAt(invoice({ status: 'Non payé' }).data, today), today);
});

test('days late counts calendar days', () => {
  assert.equal(daysLate('2026-11-01', today), 29);
  assert.equal(daysLate('', today), 0);
});

test('period bounds cover months, quarters and years, across year boundaries', () => {
  assert.deepEqual(periodBounds('month', '2026-02-10'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(periodBounds('previousMonth', '2026-01-15'), { from: '2025-12-01', to: '2025-12-31' });
  assert.deepEqual(periodBounds('quarter', today), { from: '2026-10-01', to: '2026-12-31' });
  assert.deepEqual(periodBounds('previousQuarter', '2026-02-01'), { from: '2025-10-01', to: '2025-12-31' });
  assert.deepEqual(periodBounds('year', today), { from: '2026-01-01', to: '2026-12-31' });
  assert.deepEqual(periodBounds('previousYear', today), { from: '2025-01-01', to: '2025-12-31' });
});

test('declarable revenue uses the payment date, falls back to the invoice date and skips fictive invoices', () => {
  const records = [
    invoice({ declared: 'yes', status: 'Payé', amount: '1000', issueDate: '2026-09-20', paidAt: '2026-10-05' }),
    invoice({ declared: 'yes', status: 'Payé', amount: '200', issueDate: '2026-11-02' }),
    invoice({ status: 'Payé', amount: '5000', issueDate: '2026-11-02', paidAt: '2026-11-03' }),
    invoice({ declared: 'yes', status: 'Non payé', amount: '700', issueDate: '2026-11-02' }),
    invoice({ declared: 'yes', status: 'Payé', amount: '50', issueDate: '2026-10-01', paidAt: '2026-09-30' }),
  ];
  assert.deepEqual(declarableRevenue(records, 'quarter', today), { total: 120000, count: 2, withoutPaymentDate: 1, from: '2026-10-01', to: '2026-12-31' });
  assert.equal(declarableRevenue(records, 'previousQuarter', today).total, 5000);
});

test('payment date is set when paid, kept when already known and cleared when unpaid', () => {
  assert.equal(nextPaidAt('Payé', '', '', today), today);
  assert.equal(nextPaidAt('Payé', '2026-11-12', '', today), '2026-11-12');
  assert.equal(nextPaidAt('Payé', '', '2026-11-10', today), '2026-11-10');
  assert.equal(nextPaidAt('Payé', '2026-12-25', '', today), today);
  assert.equal(nextPaidAt('Non payé', '2026-11-12', '2026-11-10', today), '');
});

test('potential revenue counts every issued invoice of the period as if paid, including undeclared ones', () => {
  const records: { kind: string; data: Record<string, string> }[] = [
    invoice({ declared: 'yes', status: 'Payé', amount: '1000', issueDate: '2026-10-05' }),
    invoice({ declared: 'yes', status: 'Non payé', amount: '450', issueDate: '2026-11-20' }),
    invoice({ status: 'Non payé', amount: '5000', issueDate: '2026-11-01' }),
    invoice({ declared: 'yes', status: 'Non payé', amount: '300', issueDate: '2026-09-30' }),
    { kind: 'invoice', data: { declared: 'yes', amount: '999', issueDate: '2026-11-02' } },
  ];
  assert.deepEqual(potentialRevenue(records, 'quarter', today), { total: 645000, count: 3, undeclared: 500000, undeclaredCount: 1 });
});

test('unsent invoices are neither due nor late until they are sent', () => {
  const records: { kind: string; data: Record<string, string> }[] = [
    invoice({ declared: 'yes', status: 'Non payé', unsent: 'yes', amount: '800', dueDate: '2026-11-01' }),
    invoice({ declared: 'yes', status: 'Non payé', amount: '450', dueDate: '2026-11-01' }),
    invoice({ status: 'Non payé', unsent: 'yes', amount: '5000', dueDate: '2026-11-01' }),
  ];
  assert.equal(collectionState(records[0].data, today), 'unsent');
  assert.equal(collectionState(records[2].data, today), 'fictive');
  assert.deepEqual(collectionSummary(records, today), { toCollect: 45000, toCollectCount: 1, late: 45000, lateCount: 1, unconfirmedCount: 0, unsent: 80000, unsentCount: 1 });
});

test('a replaced invoice never doubles collection, potential or declarable revenue', () => {
  const original = { id: 'original', ...invoice({ declared: 'yes', status: 'Non payé', amount: '270', issueDate: '2026-11-06', dueDate: '2026-11-20' }) };
  const child = { id: 'child', ...invoice({ replacesInvoiceId: 'original', declared: 'yes', status: 'Non payé', unsent: 'yes', amount: '300', issueDate: '2026-11-30', dueDate: '2026-11-20' }) };
  assert.deepEqual(collectionSummary([original, child], today), { toCollect: 0, toCollectCount: 0, late: 0, lateCount: 0, unconfirmedCount: 0, unsent: 30000, unsentCount: 1 });
  assert.deepEqual(potentialRevenue([original, child], 'month', today), { total: 30000, count: 1, undeclared: 0, undeclaredCount: 0 });
  assert.equal(collectionSummary([original], today).toCollect, 27000);
  const paidOriginal = { ...original, data: { ...original.data, status: 'Payé', paidAt: today } };
  const paidChild = { ...child, data: { ...child.data, status: 'Payé', paidAt: today, unsent: '' } };
  assert.equal(declarableRevenue([paidOriginal, paidChild], 'month', today).total, 30000);
  assert.equal(collectionSummary([original, { ...child, data: { ...child.data, unsent: '' } }], today).toCollect, 30000);
});
