import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slugsProjets } from '../src/parcours/projets-liste';
import type { Resultats } from '../src/parcours/projets/commun/resultats';

const read = (locale: string) => JSON.parse(readFileSync(new URL(`../messages/${locale}/resultats.json`, import.meta.url), 'utf8')) as Record<string, Resultats>;

test('measured results exist in both languages, for known projects, and always say how they were measured', () => {
  const [fr, en] = [read('fr'), read('en')];
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  for (const [slug, entry] of Object.entries(fr)) {
    assert.ok((slugsProjets as readonly string[]).includes(slug), slug);
    assert.ok(entry.gains.length > 0, slug);
    assert.equal(entry.gains.length, en[slug].gains.length, slug);
    assert.equal(!!entry.avis, !!en[slug].avis, slug);
    for (const { gains, avis } of [entry, en[slug]]) {
      for (const gain of gains) assert.ok(gain.texte.trim() && gain.mesure.trim(), slug);
      if (avis) assert.ok(avis.texte.trim() && avis.auteur.trim(), slug);
    }
  }
});
