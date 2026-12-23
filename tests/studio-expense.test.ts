import test from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../src/lib/studio';
import { contactInvoices, expensePeriodTotal, newExpenseProblem, sortExpenses } from '../src/lib/studio-expense';
import { parseFile, serializeFile } from '../src/lib/studio-format';

const expense = (id: string, data: Record<string, string>) => ({ id, kind: 'expense', data });

test('a new expense needs an amount and a date', () => {
  assert.ok(newExpenseProblem({ name: 'Domaine', date: '2026-12-01' }));
  assert.ok(newExpenseProblem({ name: 'Domaine', amount: '10' }));
  assert.equal(newExpenseProblem({ name: 'Domaine', amount: '10', date: '2026-12-01' }), null);
});

test('an old expense without amount or date still passes clean', () => {
  assert.ok(clean('expense', { name: 'Ancienne' }));
  assert.equal(clean('expense', { name: 'X', paymentMode: 'Bitcoin' }), null);
  assert.equal(clean('expense', { name: 'X', paymentMode: 'Carte', receipt: 'F-12.pdf' })?.receipt, 'F-12.pdf');
});

test('payment mode and receipt survive a file round trip', () => {
  const data = clean('expense', { name: 'Domaine', amount: '10', date: '2026-12-01', status: 'Payé', paymentMode: 'Virement', receipt: 'F-12.pdf' })!;
  const id = 'ab12cd34-3333-4333-8333-333333333333';
  const text = serializeFile('expense', { id, data });
  const back = parseFile('expense', text);
  assert.ok(back.ok);
  if (back.ok) { assert.equal(back.data.paymentMode, 'Virement'); assert.equal(back.data.receipt, 'F-12.pdf'); }
});

test('expenses are sorted newest first, undated last', () => {
  const items = [expense('a', {}), expense('b', { date: '2026-01-05' }), expense('c', { date: '2026-03-01' })];
  assert.deepEqual(sortExpenses(items).map(item => item.id), ['c', 'b', 'a']);
});

test('period total counts dated expenses of the period', () => {
  const items = [expense('a', { date: '2026-12-02', amount: '10,50' }), expense('b', { date: '2026-12-20', amount: '4' }), expense('c', { date: '2026-11-30', amount: '99' }), expense('d', { amount: '5' })];
  const result = expensePeriodTotal(items, 'month', '2026-12-22');
  assert.equal(result.total, 1450); assert.equal(result.count, 2);
  assert.equal(expensePeriodTotal(items, 'previousMonth', '2026-12-22').count, 1);
});

test('contact invoices are found by clientId', () => {
  const items = [{ id: '1', kind: 'invoice', data: { clientId: 'x', issueDate: '2026-01-01' } }, { id: '2', kind: 'invoice', data: { clientId: 'x', issueDate: '2026-02-01' } }, { id: '3', kind: 'invoice', data: { clientId: 'y', issueDate: '' } }];
  assert.deepEqual(contactInvoices(items, 'x').map(item => item.id), ['2', '1']);
  assert.equal(contactInvoices(items, '').length, 0);
});
