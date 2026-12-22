import test from 'node:test';
import assert from 'node:assert/strict';
import { csvValue, csvFile, purchaseRegister, registerYears, revenueRegister } from '../src/lib/studio-registers';
import { clean } from '../src/lib/studio';

const invoice = (id: string, data: Record<string, string>) => ({ id, kind: 'invoice', data: { issuedAt: '2026-01-01T00:00:00Z', declared: 'yes', status: 'Payé', ...data } });

test('csv values are quoted when needed and formulas are neutralised', () => {
  assert.equal(csvValue('a;b'), '"a;b"');
  assert.equal(csvValue('dit "oui"'), '"dit ""oui"""');
  assert.equal(csvValue('=SOMME(A1)'), "'=SOMME(A1)");
  assert.equal(csvValue('simple'), 'simple');
  assert.equal(csvFile([['a', 'b']]), '\uFEFFa;b\r\n');
});

test('revenue register lists payments of the year in date order with a total', () => {
  const records = [
    invoice('b', { invoiceNumber: 'F-2', client: 'Beta; SAS', amount: '100.50', paidAt: '2026-05-02', issueDate: '2026-04-01', paymentMethod: 'Chèque', items: JSON.stringify([{ name: 'Audit', description: '', quantity: '1', unitPrice: '100.50' }]) }),
    invoice('a', { invoiceNumber: 'F-1', client: 'Alpha', amount: '200', paidAt: '2026-02-01', issueDate: '2026-01-10', name: 'Site' }),
    invoice('c', { invoiceNumber: 'F-3', client: 'Gamma', amount: '50', issueDate: '2026-06-01' }),
    invoice('d', { invoiceNumber: 'F-4', client: 'Hors', amount: '10', paidAt: '2026-03-01', declared: '' }),
    invoice('e', { invoiceNumber: 'F-5', client: 'Vieux', amount: '10', paidAt: '2025-03-01' }),
    invoice('f', { invoiceNumber: 'F-6', client: 'Remplacée', amount: '70', paidAt: '2026-03-01' }),
    { ...invoice('g', { invoiceNumber: 'F-6b', client: 'Remplacante', amount: '70', status: 'Non payé', replacesInvoiceId: 'f' }) },
  ];
  const result = revenueRegister(records, 2026);
  const lines = result.csv.replace('\uFEFF', '').split('\r\n');
  assert.equal(result.filename, 'Livre des recettes 2026.csv');
  assert.equal(lines[1], '01/02/2026;F-1;Alpha;Site;200,00;;');
  assert.equal(lines[2], '02/05/2026;F-2;"Beta; SAS";Audit;100,50;Chèque;');
  assert.equal(lines[3], '01/06/2026;F-3;Gamma;;50,00;;Oui');
  assert.equal(lines[4], 'Total;;;;350,50;;');
  assert.equal(result.count, 3); assert.equal(result.undated, 1);
});

test('purchase register keeps paid expenses of the year', () => {
  const expense = (data: Record<string, string>) => ({ kind: 'expense', data: { status: 'Payé', ...data } });
  const result = purchaseRegister([
    expense({ name: 'Domaine', date: '2026-03-04', amount: '12.5', category: 'Logiciel', paymentMode: 'Carte', receipt: 'F-12.pdf' }),
    expense({ name: 'Ancien', date: '2025-03-04', amount: '5' }),
    expense({ name: 'À payer', date: '2026-03-05', amount: '5', status: 'À payer' }),
    expense({ name: 'Matériel', date: '2026-01-02', amount: '100' }),
  ], 2026);
  const lines = result.csv.replace('\uFEFF', '').split('\r\n');
  assert.equal(lines[1], '02/01/2026;Matériel;;100,00;;');
  assert.equal(lines[2], '04/03/2026;Domaine;Logiciel;12,50;Carte;F-12.pdf');
  assert.equal(lines[3], 'Total;;;112,50;;');
});

test('years come from payments and expenses, newest first', () => {
  assert.deepEqual(registerYears([invoice('a', { paidAt: '2024-02-01' }), { kind: 'expense', data: { date: '2025-01-01' } }], 2026), [2026, 2025, 2024]);
});

test('paymentMethod is a stored invoice field with a closed list', () => {
  assert.equal(clean('invoice', { name: 'F', paymentMethod: 'Chèque' })?.paymentMethod, 'Chèque');
  assert.equal(clean('invoice', { name: 'F' })?.paymentMethod, '');
  assert.equal(clean('invoice', { name: 'F', paymentMethod: 'Bitcoin' }), null);
});
