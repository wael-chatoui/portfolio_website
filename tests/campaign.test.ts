import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campaignUrl } from '../src/lib/site';

test('campaign links preserve the actual product route and contain no personal data', () => {
  const url = new URL(campaignUrl('https://motapli.com', 'motapli', '/en/teachers?lang=en#access'));
  assert.equal(url.origin, 'https://motapli.com');
  assert.equal(url.pathname, '/en/teachers');
  assert.equal(url.searchParams.get('lang'), 'en');
  assert.equal(url.hash, '#access');
  assert.deepEqual([...url.searchParams.keys()].sort(), ['lang', 'utm_campaign', 'utm_content', 'utm_medium', 'utm_source']);
  assert.equal(url.searchParams.get('utm_source'), 'portfolio');
  assert.equal(url.searchParams.get('utm_content'), 'motapli');
});

test('the training notebook link opens its public demo', () => {
  const url = new URL(campaignUrl('https://fluide-ppl.vercel.app', 'fluide', '/welcome#exemple'));
  assert.equal(url.pathname, '/welcome');
  assert.equal(url.hash, '#exemple');
  assert.equal(url.searchParams.get('utm_campaign'), 'produits');
  assert.deepEqual([...url.searchParams.keys()].sort(), ['utm_campaign', 'utm_content', 'utm_medium', 'utm_source']);
});
