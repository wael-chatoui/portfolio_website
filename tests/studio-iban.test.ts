import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatIban } from '../src/lib/studio-iban';

test('an IBAN is grouped by 4 characters', () => {
  assert.equal(formatIban('FR7630006000011234567890189'), 'FR76 3000 6000 0112 3456 7890 189');
  assert.equal(formatIban('fr76 3000  6000011234567890189 '), 'FR76 3000 6000 0112 3456 7890 189');
});

test('an empty IBAN stays empty', () => {
  assert.equal(formatIban(''), '');
  assert.equal(formatIban(undefined), '');
  assert.equal(formatIban('FR76'), 'FR76');
});
