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
