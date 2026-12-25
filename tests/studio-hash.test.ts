import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRoute, routeHash } from '../src/lib/studio-hash';

test('hashes give the section', () => {
  assert.deepEqual(parseRoute('#projets'), { section: 'project', filter: 'all' });
  assert.deepEqual(parseRoute('#gains'), { section: 'gain', filter: 'all' });
  assert.deepEqual(parseRoute('#depenses'), { section: 'expense', filter: 'all' });
  assert.deepEqual(parseRoute('#sauvegardes'), { section: 'backup', filter: 'all' });
});

test('no hash or an unknown hash gives the overview', () => {
  assert.deepEqual(parseRoute(''), { section: 'overview', filter: 'all' });
  assert.deepEqual(parseRoute('#nimporte'), { section: 'overview', filter: 'all' });
});

test('the invoice filter is kept, other sections ignore it', () => {
  assert.deepEqual(parseRoute('#facturation/retard'), { section: 'invoice', filter: 'late' });
  assert.deepEqual(parseRoute('#facturation/inconnu'), { section: 'invoice', filter: 'all' });
  assert.deepEqual(parseRoute('#projets/retard'), { section: 'project', filter: 'all' });
});

test('routeHash is the inverse of parseRoute', () => {
  for (const hash of ['', '#projets', '#gains', '#contacts', '#facturation', '#facturation/a-encaisser', '#depenses', '#sauvegardes']) {
    assert.equal(routeHash(parseRoute(hash)), hash);
  }
  assert.equal(routeHash({ section: 'overview', filter: 'late' }), '');
});

test('the page of an invoice has its own address, by id: two invoices can share a number', () => {
  assert.deepEqual(parseRoute('#facturation/facture/3b04b485-1d45-41d7-86d1-cc9381a50065'), { section: 'invoice', filter: 'all', invoice: { page: 'open', id: '3b04b485-1d45-41d7-86d1-cc9381a50065' } });
  assert.deepEqual(parseRoute('#facturation/nouvelle'), { section: 'invoice', filter: 'all', invoice: { page: 'new' } });
  assert.deepEqual(parseRoute('#facturation/nouvelle/c-1'), { section: 'invoice', filter: 'all', invoice: { page: 'new', contactId: 'c-1' } });
  assert.deepEqual(parseRoute('#facturation/importer'), { section: 'invoice', filter: 'all', invoice: { page: 'import' } });
  assert.deepEqual(parseRoute('#facturation/rectifier/i-1'), { section: 'invoice', filter: 'all', invoice: { page: 'correct', id: 'i-1' } });
  for (const hash of ['#facturation/facture/i-1', '#facturation/nouvelle', '#facturation/nouvelle/c-1', '#facturation/importer', '#facturation/rectifier/i-1']) assert.equal(routeHash(parseRoute(hash)), hash);
});

test('an incomplete or odd invoice address gives the list, never a page', () => {
  for (const hash of ['#facturation/facture', '#facturation/facture/', '#facturation/facture/a/b', '#facturation/facture/a%20b', '#facturation/rectifier', '#facturation/importer/x', '#facturation/nouvelle/']) {
    assert.deepEqual(parseRoute(hash), { section: 'invoice', filter: 'all' }, hash);
  }
  assert.deepEqual(parseRoute('#projets/facture/i-1'), { section: 'project', filter: 'all' });
});

test('the filter of the payments to confirm has its address', () => {
  assert.equal(routeHash({ section: 'invoice', filter: 'unconfirmed' }), '#facturation/a-confirmer');
  assert.deepEqual(parseRoute('#facturation/a-confirmer'), { section: 'invoice', filter: 'unconfirmed' });
});
