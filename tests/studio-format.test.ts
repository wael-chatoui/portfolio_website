import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean, type Kind } from '../src/lib/studio';
import { escapeNotes, fileNameFor, numberFromFileName, parseFile, renamedFileName, safeFileName, serializeFile, studioReadme, unescapeNotes, type StoreKind } from '../src/lib/studio-format';

// Fictional data only.
const ids = {
  project: '1a2b3c4d-1111-4111-8111-111111111111',
  contact: '1d7a4ea6-2222-4222-8222-222222222222',
  expense: 'ab12cd34-3333-4333-8333-333333333333',
  invoice: '22b889b9-4444-4444-8444-444444444444',
  gain: '33c990ca-5555-4555-8555-555555555555',
};
const rates = JSON.stringify([
  { from: '2026-10-01', amount: '100', per: 'jour', state: 'accepté' },
  { from: '2027-01-01', amount: '1200.50', per: 'mois', state: 'visé' },
]);
const achievements = JSON.stringify([{ date: '2026-11-02', text: 'Première version en ligne' }, { date: '2026-10', text: 'Maquette', deadline: 'tenu', incident: 'sans panne' }, { date: '2026', text: 'Cadrage [v2]', deadline: 'dépassé' }]);
const examples: Record<Kind, Record<string, string>> = {
  project: { name: 'Exemple', category: 'Produit', status: 'En cours', priority: 'Haute', next: 'Envoyer la démo', url: 'https://exemple.test', rates, daysPerWeek: '4', missionEnd: '2027-06-30', achievements, workedDays: '20', notes: 'Texte libre.\nDeux lignes.' },
  contact: { name: 'Camille Test', company: 'ATELIER EXEMPLE', email: 'contact@exemple.test', status: 'Client', legalName: 'ATELIER EXEMPLE', billingAddress: '12 rue Fictive\n75000 Ville', siret: '123 456 789 00012', driveFolder: 'Atelier', notes: 'Un client "tout à fait" fictif : ok.' },
  expense: { name: 'Nom de domaine', category: 'Outils', amount: '10.00', date: '2026-12-01', status: 'Payé', notes: '' },
  gain: { name: 'Traitement allégé', projectId: ids.project, type: 'Argent économisé', proof: 'mesuré', state: 'en service', startedAt: '2026-11-05', before: '30', after: '12.5', unit: '$', unitValue: '0.9', period: 'par jour', share: '80', workDays: '2', measuredAt: '2026-11-20', method: 'Relevé : sept jours avant, sept jours après', deadline: 'tenu', incident: 'sans panne', quote: '« Bien plus rapide »\nMerci.', quoteAuthor: 'Camille Test', notes: 'Texte libre.' },
  invoice: { name: 'Journée de test', invoiceNumber: 'INV013', issueDate: '2026-11-02', issuedAt: '2026-11-02T10:00:00.000Z', dueDate: '2026-12-02', billingMode: 'daily', language: 'fr', declared: 'yes', clientId: ids.contact, client: 'Atelier Exemple', projectId: ids.project, items: '[{"name":"Journée de travail","description":"","quantity":"3","unitPrice":"70"}]', amount: '210.00', status: 'Non payé', historical: 'yes', sourceSha256: 'a'.repeat(64), pdfFileId: 'fichier-1', notes: 'Texte libre.' },
};
const back = (kind: StoreKind, data: Record<string, string>, extra: Record<string, string> = {}, computed = '') => {
  const text = serializeFile(kind, { id: ids.project, createdAt: '2026-11-02T10:00:00.000Z', data, extra, computed });
  const parsed = parseFile(kind, text);
  assert.ok(parsed.ok, parsed.ok ? '' : parsed.problem);
  return { text, parsed: parsed as Extract<typeof parsed, { ok: true }> };
};

for (const kind of ['project', 'contact', 'expense', 'invoice', 'gain'] as const) {
  test(`${kind}: clean(parse(serialize(x))) equals x`, () => {
    const data = clean(kind, examples[kind])!;
    assert.ok(data);
    const { parsed } = back(kind, data);
    assert.deepEqual(clean(kind, parsed.data), data);
    assert.equal(parsed.id, ids.project);
    assert.equal(parsed.createdAt, '2026-11-02T10:00:00.000Z');
    assert.deepEqual(parsed.warnings, []);
  });
}

test('work done on top of the mission is a short file named after its day', () => {
  const data = clean('gain', { ...examples.gain, name: 'Installation sur place', type: 'Hors mission', startedAt: '2026-11-12', hours: '1,5', quote: '', quoteAuthor: '', quoteDate: '', publicOk: '', approvedBy: '', approvedAt: '', notes: 'Trajet non compté.' })!;
  const { text, parsed } = back('gain', data);
  assert.equal(text, `---\nid: ${ids.project}\ncreatedAt: 2026-11-02T10:00:00.000Z\nname: Installation sur place\nprojectId: ${ids.project}\ntype: Hors mission\nstartedAt: 2026-11-12\nhours: 1.5\n---\nTrajet non compté.\n`);
  assert.deepEqual(clean('gain', parsed.data), data);
  assert.equal(fileNameFor('gain', data, ids.project, new Set()), '2026-11-12 Installation sur place.md');
});

test('the project layout matches the documented example', () => {
  const { text } = back('project', clean('project', examples.project)!, {}, '<!-- auto -->\nFacturé : 0,00 €\n<!-- /auto -->');
  assert.match(text, /^---\nid: 1a2b3c4d-1111-4111-8111-111111111111\ncreatedAt: 2026-11-02T10:00:00.000Z\nname: Exemple\ncategory: Produit\n/);
  assert.match(text, /tempsCorrige: 20\n---\n## Mes tarifs\n\| À partir du \| Montant \| Par \| État \|\n\|---\|---\|---\|---\|\n\| 2026-10-01 \| 100 \| jour \| accepté \|\n\| 2027-01-01 \| 1200\.50 \| mois \| visé \|\n/);
  assert.match(text, /## Ce que le projet m'a rapporté\n<!-- auto -->\nFacturé : 0,00 €\n<!-- \/auto -->\n\n## Réalisations\n- 2026-11-02 : Première version en ligne\n- 2026-10 \[délai tenu, sans panne\] : Maquette\n- 2026 \[délai dépassé\] : Cadrage \[v2\]\n\n## Notes libres\nTexte libre\.\nDeux lignes\.\n$/);
  assert.ok(!text.includes('workedDays') && !text.includes('rates:'));
});

test('invoices write a generated title that is ignored on read, and keep raw JSON on one line', () => {
  const { text, parsed } = back('invoice', clean('invoice', examples.invoice)!);
  assert.match(text, /\nitems: \[\{"name":"Journée de travail","description":"","quantity":"3","unitPrice":"70"\}\]\n/);
  assert.match(text, /\n---\n# INV013, Atelier Exemple, 210,00 €\n\n## Notes\nTexte libre\.\n$/);
  assert.equal(parsed.data.notes, 'Texte libre.');
  assert.ok(!('sourcePdf' in parsed.data));
  assert.equal(parseFile('invoice', text.replace('# INV013, Atelier Exemple, 210,00 €', '# Autre titre')).ok, true);
});

test('invoice data never writes sourcePdf, and empty values are omitted', () => {
  const text = serializeFile('invoice', { id: ids.invoice, data: { ...clean('invoice', examples.invoice)!, sourcePdf: 'JVBERi0=' } });
  assert.ok(!text.includes('sourcePdf') && !text.includes('JVBERi0'));
  assert.ok(!/^iban:/m.test(text));
});

test('values with quotes, brackets, hashes, edges or line breaks are quoted and come back identical', () => {
  const awkward = ['"entre guillemets"', '[crochet]', '{accolade}', '# dièse', ' espace avant', 'espace après ', 'deux\nlignes', 'a\rb', 'sép\u2028arateur', 'sép\u2029arateur', 'nel\u0085', 'tab\tinside', 'deux: points', 'back\\slash', 'accent éàü ✓', '- tiret'];
  for (const value of awkward) {
    const { text, parsed } = back('contact', { name: 'Test', status: value });
    assert.equal(parsed.data.status, value, JSON.stringify(value));
    const frontMatter = text.split('\n---\n')[0];
    assert.ok(!/[\r\u2028\u2029\u0085]/.test(frontMatter), 'no raw line separator in the front matter');
  }
});

test('hostile notes round trip in every kind and cannot forge structure', () => {
  const hostile = [
    '## Réalisations\n- 2099-01-01 : faux',
    '---\nid: autre\n---',
    '<!-- auto -->\nFaux bloc\n<!-- /auto -->',
    '\\## déjà échappé',
    '\\\\---',
    'ligne\r## Notes libres\rnouvelle',
    'a\u2028## Gains du client\u2029---',
    'a\u0085## Notes',
    '## ',
    '  ## indentée',
    '# titre simple',
    'texte | avec | pipes',
  ].join('\n');
  for (const kind of ['project', 'contact', 'expense', 'invoice'] as const) {
    const data = clean(kind, { ...examples[kind], notes: hostile })!;
    const { text, parsed } = back(kind, data);
    assert.equal(parsed.data.notes, data.notes, kind);
    assert.deepEqual(parsed.warnings, [], kind);
    // Structure is intact: the rates and achievements of the example did not change.
    assert.deepEqual(clean(kind, parsed.data), data, kind);
    for (const line of text.split(/\r\n|[\n\r\u000b\u000c\u0085\u2028\u2029]/).slice(0)) {
      if (kind === 'project' && /^## /.test(line)) assert.ok(['Mes tarifs', 'Réalisations', 'Notes libres'].includes(line.slice(3)), line);
    }
  }
  for (const text of [hostile, '', '\\', '---', '\\---\n---', '## a\n\\## b\n\\\\## c']) assert.equal(unescapeNotes(escapeNotes(text)), text);
});

test('notes in the project stay last even when they look like headings', () => {
  const data = clean('project', { name: 'Exemple', notes: '## Réalisations\n- 2099-01-01 : faux', achievements: JSON.stringify([{ date: '2026-01-02', text: 'vrai' }]) })!;
  const { parsed } = back('project', data);
  assert.equal(JSON.parse(parsed.data.achievements).length, 1);
  assert.equal(parsed.data.notes, data.notes);
});

test('unknown keys are kept verbatim in extra and written back', () => {
  const text = `---\nid: ${ids.contact}\nname: Camille\ncouleur: bleu: foncé\nautre: "[1,2]"\n---\nNotes\n`;
  const parsed = parseFile('contact', text);
  assert.ok(parsed.ok);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.extra, { couleur: 'bleu: foncé', autre: '"[1,2]"' });
  const again = serializeFile('contact', { id: parsed.id, data: parsed.data, extra: parsed.extra });
  assert.match(again, /\ncouleur: bleu: foncé\nautre: "\[1,2\]"\n---\n/);
  const tooMany = `---\n${Array.from({ length: 51 }, (_, index) => `k${index}: v`).join('\n')}\n---\n`;
  assert.equal(parseFile('contact', tooMany).ok, false);
  assert.equal(parseFile('contact', `---\nname: A\nlong: ${'x'.repeat(2001)}\n---\n`).ok, false);
});

test('malformed files are reported, never thrown', () => {
  assert.equal(parseFile('project', '').ok, false);
  assert.equal(parseFile('project', 'Juste du texte').ok, false);
  assert.equal(parseFile('project', '---\nname: A\n').ok, false);
  const bad = parseFile('contact', '---\nname: A\nceci n\'est pas une clé\n  - continuation\nname: B\n---\nok');
  assert.ok(bad.ok);
  if (bad.ok) { assert.equal(bad.data.name, 'A'); assert.equal(bad.warnings.length, 3); assert.equal(bad.data.notes, 'ok'); }
  const quote = parseFile('contact', '---\nname: A\nstatus: "pas fermé\n---\n');
  assert.ok(quote.ok);
  if (quote.ok) { assert.equal(quote.data.status, undefined); assert.equal(quote.warnings.length, 1); }
  const table = parseFile('project', '---\nname: A\n---\n## Mes tarifs\n| Truc | Machin |\n|---|---|\n| a | b |\n');
  assert.equal(table.ok, false);
  const rows = parseFile('project', '---\nname: A\n---\n## Mes tarifs\n| À partir du | Montant | Par | État |\n|---|---|---|---|\n| 2026-01-01 | 1 | jour | accepté | trop |\n| 01/02/2026 | 2 | Mois | |\n\n## Inconnue\ntexte\n\ndu texte\n');
  assert.ok(rows.ok);
  if (rows.ok) { assert.deepEqual(JSON.parse(rows.data.rates), [{ from: '01/02/2026', amount: '2', per: 'mois', state: 'accepté' }]); assert.ok(rows.warnings.length >= 2); assert.match(rows.data.notes, /trop/); }
  const bom = parseFile('contact', '\ufeff---\r\nname: Crlf\r\n---\r\nNotes\r\nsuite\r\n');
  assert.ok(bom.ok);
  if (bom.ok) { assert.equal(bom.data.name, 'Crlf'); assert.equal(bom.data.notes, 'Notes\r\nsuite'); }
});

test('achievements written before the marks are read as they were, and an unknown mark is never lost', () => {
  const file = (line: string) => parseFile('project', `---\nname: A\n---\n## Réalisations\n${line}\n`);
  const old = file('- 2026-11-02 : Texte [avec crochets] : et deux points');
  assert.ok(old.ok); if (old.ok) { assert.deepEqual(JSON.parse(old.data.achievements), [{ date: '2026-11-02', text: 'Texte [avec crochets] : et deux points' }]); assert.deepEqual(old.warnings, []); }
  const hand = file('- 02/11/2026 [Sans panne, DÉLAI TENU]: Texte');
  assert.ok(hand.ok); if (hand.ok) assert.deepEqual(JSON.parse(hand.data.achievements), [{ date: '2026-11-02', text: 'Texte', incident: 'sans panne', deadline: 'tenu' }]);
  const unknown = file('- 2026-11-02 [presque] : Texte');
  assert.ok(unknown.ok); if (unknown.ok) { assert.equal(unknown.data.achievements, ''); assert.match(unknown.data.notes, /presque/); assert.equal(unknown.warnings.length, 1); }
});

test('a table of gains from the former version joins the notes instead of being lost', () => {
  const former = parseFile('project', '---\nname: A\n---\n## Gains du client\n| Gain | Valeur |\n|---|---|\n| Temps | 12 |\n\n## Notes libres\nDéjà là.\n');
  assert.ok(former.ok); if (former.ok) { assert.match(former.data.notes, /^Déjà là\./); assert.match(former.data.notes, /\| Temps \| 12 \|/); }
});

test('the generated block is kept as read and ignored as data', () => {
  const data = clean('project', examples.project)!;
  const computed = '<!-- auto -->\nFacturé : 5,00 €\n<!-- /auto -->\nTemps retenu : 20 jours';
  const { parsed } = back('project', data, {}, computed);
  assert.equal(parsed.computed, computed);
  assert.equal(parsed.data.workedDays, '20');
  const hand = serializeFile('project', { id: ids.project, data }).replace('## Notes libres', `## Ce que le projet m’a rapporté\ntexte à la main\n\n## Notes libres`);
  const reparsed = parseFile('project', hand);
  assert.ok(reparsed.ok && reparsed.computed === 'texte à la main');
});

test('file names are readable, safe, and unique without case', () => {
  assert.equal(safeFileName('AI Call / Blackbox'), 'AI Call - Blackbox');
  assert.equal(safeFileName('../../etc/passwd'), 'etc-passwd');
  assert.equal(safeFileName('..'), 'Sans nom');
  assert.equal(safeFileName('a\u0000b\u2028c:d*e?'), 'a-b-c-d-e');
  assert.equal(safeFileName('x'.repeat(300)).length, 100);
  const taken = new Set<string>();
  assert.equal(fileNameFor('project', { name: 'Phoenix' }, ids.project, taken), 'Phoenix.md');
  taken.add('phoenix.md');
  assert.equal(fileNameFor('project', { name: 'PHOENIX' }, ids.project, taken), 'PHOENIX (1a2b3c4d).md');
  assert.equal(fileNameFor('contact', { name: 'Camille' }, ids.contact, new Set()), 'Camille.md');
  assert.equal(fileNameFor('expense', { name: 'Domaine', date: '2026-12-01' }, ids.expense, new Set()), '2026-12-01 Domaine.md');
  assert.equal(fileNameFor('invoice', { invoiceNumber: 'INV023' }, ids.invoice, new Set()), 'INV023.md');
  assert.equal(fileNameFor('invoice', { invoiceNumber: 'INV-0012' }, ids.invoice, new Set()), 'INV012.md');
  assert.equal(fileNameFor('invoice', { invoiceNumber: 'INV007' }, ids.invoice, new Set(['inv007.md'])), 'INV007 (22b889b9).md');
  assert.equal(fileNameFor('profile', { name: 'X' }, ids.invoice, new Set(['profil.md'])), 'Profil.md');
  const draft = fileNameFor('invoice', { name: 'Mission' }, ids.invoice, new Set());
  assert.equal(draft, 'Brouillon Mission.md');
  assert.equal(renamedFileName(draft, 'invoice', { name: 'Mission', invoiceNumber: 'INV024' }, ids.invoice, new Set()), 'INV024.md');
  assert.equal(renamedFileName('INV024.md', 'invoice', { invoiceNumber: 'INV024' }, ids.invoice, new Set()), 'INV024.md');
  assert.equal(renamedFileName('Phoenix.md', 'project', { name: 'Autre' }, ids.project, new Set()), 'Phoenix.md');
  assert.equal(numberFromFileName('INV023 (22b889b9).md'), 'INV023');
  assert.equal(numberFromFileName('Notes INV023.md'), '');
});

test('the read-me describes the layout without naming anyone', () => {
  const text = studioReadme();
  for (const word of ['Projets', 'Contacts', 'Dépenses', 'Suivi des factures', 'Profil.md', 'tempsCorrige']) assert.ok(text.includes(word), word);
});

test('handwritten text the format does not recognise joins the notes instead of being lost', () => {
  const file = ['---', 'id: 1a2b3c4d-1111-4111-8111-111111111111', 'name: Projet test', '---', 'Phrase en tête.', '## Gains du client', 'Le client est content.', '## Réalisations', '- 2026-11 : Au mois', '- 05/11/2026 : Au jour', '- hier : Sans date', '## Idées', 'Une idée.', '## Notes libres', 'Mes notes.'].join('\n');
  const parsed = parseFile('project', file);
  assert.ok(parsed.ok);
  assert.deepEqual(JSON.parse(parsed.data.achievements), [{ date: '2026-11', text: 'Au mois' }, { date: '2026-11-05', text: 'Au jour' }]);
  for (const text of ['Mes notes.', 'Phrase en tête.', 'Le client est content.', '- hier : Sans date', 'Idées', 'Une idée.']) assert.ok(parsed.data.notes.includes(text), text);
  const again = parseFile('project', serializeFile('project', { id: parsed.id, data: parsed.data }));
  assert.ok(again.ok);
  const filled = (data: Record<string, string>) => Object.fromEntries(Object.entries(data).filter(([, value]) => value));
  assert.deepEqual(filled(again.data), filled(parsed.data));
  assert.deepEqual(again.warnings, []);
});

test('an invoice file keeps its reminder history, and an old file without it still loads', () => {
  const data = clean('invoice', { name: 'Mission', invoiceNumber: 'F-1', reminderHistory: '["2026-12-12"]' })!;
  assert.equal(back('invoice', data).parsed.data.reminderHistory, '["2026-12-12"]');
  assert.equal(back('invoice', clean('invoice', { name: 'Mission' })!).parsed.data.reminderHistory || '', '');
});
