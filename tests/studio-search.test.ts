import assert from 'node:assert/strict';
import test from 'node:test';
import { foldText, invoiceSearchFields, matchesSearch } from '../src/lib/studio-search';

const invoice = { name: 'Support téléphonique', client: 'Société Équinoxe', amount: '1350', issueDate: '2026-09-28', status: 'Non payé' };

test('foldText removes accents, case and extra spaces', () => {
  assert.equal(foldText('  Téléphonique   ÉQUIPE '), 'telephonique equipe');
});

test('search ignores accents and case', () => {
  assert.ok(matchesSearch(invoice, 'telephonique'));
  assert.ok(matchesSearch(invoice, 'SOCIETE equinoxe'));
  assert.ok(!matchesSearch(invoice, 'introuvable'));
});

test('search finds amounts as displayed', () => {
  for (const query of ['1 350', '1350', '1 350,00', '1350,00', '1\u202f350', '1 350,00 €'.replace(' €', '')]) assert.ok(matchesSearch(invoice, query), query);
  assert.ok(!matchesSearch(invoice, '1 351'));
  assert.ok(matchesSearch({ amount: '29.9' }, '29,90'));
});

test('search finds dates as displayed', () => {
  assert.ok(matchesSearch(invoice, '28/09'));
  assert.ok(matchesSearch(invoice, '28/09/2026'));
  assert.ok(matchesSearch(invoice, '2026-09'));
  assert.ok(!matchesSearch(invoice, '29/09'));
});

test('an empty search matches everything', () => {
  assert.ok(matchesSearch(invoice, '  '));
});

test('an invoice is found by what it shows, not by its hidden fields', () => {
  const full = { id: 'a1b2', name: 'Maintenance', client: 'Atelier Nord', clientId: 'c-77', seller: 'Vendeur EI', taxRegime: 'franchise', declared: 'yes', unsent: 'yes', pdfDigest: 'abcdef', invoiceNumber: 'INV031', replacesInvoiceNumber: 'INV030',
    amount: '1350.00', issueDate: '2026-09-28', paidAt: '2026-10-02', purchaseOrder: 'BC-9', notes: 'Payé en deux fois', items: '[{"name":"Maintenance","description":"Sauvegardes chiffrées","quantity":"1","unitPrice":"1350"}]' };
  const finds = (query: string) => matchesSearch(invoiceSearchFields(full), query);
  for (const query of ['inv031', 'INV030', 'atelier', 'chiffrees', '02/10/2026', '1 350', 'bc-9', 'deux fois']) assert.ok(finds(query), query);
  for (const query of ['franchise', 'yes', 'vendeur', 'c-77', 'abcdef', 'unitPrice', 'quantity']) assert.ok(!finds(query), query);
});
