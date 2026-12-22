import assert from 'node:assert/strict';
import test from 'node:test';
import { foldText, matchesSearch } from '../src/lib/studio-search';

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
