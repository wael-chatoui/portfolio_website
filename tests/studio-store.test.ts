import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { billingProfileId } from '../src/lib/studio-profile';
import { kindFolders, parseFile, serializeFile, type StoreKind } from '../src/lib/studio-format';
import { ConflictError, StoreError, derivedId, loadEntries, sha256Hex, type RawFile, type StudioStore } from '../src/lib/studio-store';
import { withIssuedDigest } from '../src/lib/studio-invoice-digest';
import { MemoryStore } from '../src/lib/studio-store-memory';
import { FolderStore } from '../src/lib/studio-store-folder';

// Fictional data only.
const projectId = '1a2b3c4d-1111-4111-8111-111111111111';
const otherId = '9f8e7d6c-5555-4555-8555-555555555555';
const pdf = (text = 'un') => new TextEncoder().encode(`%PDF-1.4\n${text}\n%%EOF`);
const invoice = (extra: Record<string, string> = {}) => ({ name: 'Mission test', invoiceNumber: 'INV023', issueDate: '2026-11-02', issuedAt: '2026-11-02T10:00:00.000Z', dueDate: '2026-12-02', serviceDate: '2026-11-02', seller: 'Vendeur EI', sellerAddress: 'Adresse', sellerSiret: '12345678900012', client: 'Client Test', clientAddress: 'Rue 1', items: '[{"name":"Jour","description":"","quantity":"2","unitPrice":"70"}]', amount: '140.00', taxRegime: 'franchise', status: 'Non payé', ...extra });

type Harness = { store: StudioStore; handWrite(kind: StoreKind, name: string, text: string): Promise<string>; handEdit(fileId: string, text: string): Promise<void>; text(fileId: string): Promise<string>; cleanup(): Promise<void>; folder?: string };

function memory(): Harness {
  let tick = 0;
  const store = new MemoryStore(() => new Date(Date.UTC(2026, 0, 1, 0, 0, tick++)).toISOString());
  return { store, async handWrite(kind, name, text) { return store.putFile(kind, name, text); }, async handEdit(fileId, text) { store.editFile(fileId, text); }, async text(fileId) { return store.fileText(fileId) || ''; }, async cleanup() {} };
}
async function folder(): Promise<Harness> {
  const dir = await mkdtemp(path.join(tmpdir(), 'studio-test-'));
  const store = new FolderStore(dir);
  const place = (kind: StoreKind, name: string) => kind === 'profile' ? ['Studio', name] : ['Studio', kindFolders[kind], name];
  return {
    store, folder: dir,
    async handWrite(kind, name, text) { const parts = place(kind, name); await mkdir(path.join(dir, ...parts.slice(0, -1)), { recursive: true }); await writeFile(path.join(dir, ...parts), text); await new Promise(resolve => setTimeout(resolve, 8)); return parts.join('/'); },
    async handEdit(fileId, text) { await writeFile(path.join(dir, ...fileId.split('/')), text); },
    async text(fileId) { return readFile(path.join(dir, ...fileId.split('/')), 'utf8'); },
    async cleanup() { await rm(dir, { recursive: true, force: true }); },
  };
}

for (const [label, make] of [['MemoryStore', async () => memory()], ['FolderStore', folder]] as const) {
  describe(label, () => {
    const run = (name: string, body: (h: Harness) => Promise<void>) => test(name, async () => { const h = await make(); try { await body(h); } finally { await h.cleanup(); } });

    run('creates, lists, gets and updates records with a token', async ({ store, text }) => {
      assert.deepEqual(await store.list(), []);
      const project = await store.create('project', { name: 'Phoenix', notes: 'Une note' });
      assert.equal(project.fileName, 'Phoenix.md');
      assert.equal(project.data.notes, 'Une note');
      const listed = await store.list();
      assert.equal(listed.length, 1);
      assert.equal(listed[0].token, project.token);
      assert.equal((await store.get(project.id.toUpperCase()))?.id, project.id);
      assert.equal(await store.get('00000000-0000-4000-8000-000000000000'), null);
      const updated = await store.update({ ...project, data: { ...project.data, status: 'En cours' } }, project.token);
      assert.equal(updated.data.status, 'En cours');
      assert.notEqual(updated.token, project.token);
      assert.match(await text(updated.fileId), /status: En cours/);
      assert.equal(updated.createdAt, project.createdAt);
      const second = await store.create('project', { name: 'phoenix' });
      assert.match(second.fileName, /^phoenix \([0-9a-f]{8}\)\.md$/);
    });

    run('refuses invalid data and invalid ids', async ({ store }) => {
      await assert.rejects(store.create('project', { name: '' }), (error: StoreError) => error.status === 400);
      await assert.rejects(store.create('invoice', { name: 'x', amount: '-5' }), (error: StoreError) => error.status === 400);
      await assert.rejects(store.create('project', { name: 'x' }, { id: 'pas-un-uuid' }), (error: StoreError) => error.status === 400);
      const one = await store.create('project', { name: 'A' }, { id: projectId });
      await assert.rejects(store.create('project', { name: 'B' }, { id: one.id }), (error: StoreError) => error.status === 409);
    });

    run('a stale token gives 409 and writes nothing; a hand edit between read and write is caught', async ({ store, handEdit, text }) => {
      const project = await store.create('project', { name: 'Phoenix' });
      const before = await text(project.fileId);
      await handEdit(project.fileId, before.replace('name: Phoenix', 'name: Phoenix modifié'));
      await assert.rejects(store.update({ ...project, data: { ...project.data, status: 'Fini' } }, project.token), ConflictError);
      assert.equal(await text(project.fileId), before.replace('name: Phoenix', 'name: Phoenix modifié'));
      await assert.rejects(store.trash(project, project.token), ConflictError);
      const live = (await store.get(project.id))!;
      assert.equal(live.data.name, 'Phoenix modifié');
      const done = await store.update({ ...live, data: { ...live.data, status: 'Fini' } }, live.token);
      assert.equal(done.data.status, 'Fini');
    });

    run('a trashed file is refused and trashing removes it from the list', async ({ store }) => {
      const project = await store.create('project', { name: 'Phoenix' });
      await store.trash(project, project.token);
      assert.deepEqual(await store.list(), []);
      await assert.rejects(store.update(project, project.token), ConflictError);
      await assert.rejects(store.trash(project, project.token), ConflictError);
    });

    run('writes are serialized: concurrent creations do not collide', async ({ store }) => {
      const created = await Promise.all(Array.from({ length: 6 }, () => store.create('project', { name: 'Même nom' })));
      assert.equal(new Set(created.map(entry => entry.fileName.toLowerCase())).size, 6);
      assert.equal((await store.list()).length, 6);
    });

    run('keeps unknown keys, the generated block and the creation date across updates', async ({ store, text }) => {
      const project = await store.create('project', { name: 'Phoenix' }, { extra: { couleur: 'bleu' }, computed: '<!-- auto -->\nA\n<!-- /auto -->', createdAt: '2026-01-02T03:04:05.000Z' });
      assert.equal(project.createdAt, '2026-01-02T03:04:05.000Z');
      const next = await store.update({ ...project, data: { ...project.data, status: 'En cours' } }, project.token);
      assert.deepEqual(next.extra, { couleur: 'bleu' });
      assert.equal(next.computed, '<!-- auto -->\nA\n<!-- /auto -->');
      const replaced = await store.update(next, next.token, { computed: '<!-- auto -->\nB\n<!-- /auto -->' });
      assert.match(await text(replaced.fileId), /\nB\n/);
      assert.equal(replaced.createdAt, '2026-01-02T03:04:05.000Z');
    });

    run('profile: fixed id, one file, writable', async ({ store }) => {
      const profile = await store.create('profile', { name: 'Vendeur', invoiceSequence: '22', invoiceLastNumber: 'INV022' });
      assert.equal(profile.id, billingProfileId);
      assert.equal(profile.fileName, 'Profil.md');
      await assert.rejects(store.create('profile', { name: 'Autre' }), (error: StoreError) => error.status === 409);
      const next = await store.update({ ...profile, data: { ...profile.data, invoiceSequence: '23' } }, profile.token);
      assert.equal(next.data.invoiceSequence, '23');
      assert.equal((await store.list()).filter(entry => entry.kind === 'profile').length, 1);
    });

    run('a draft takes its number name when issued', async ({ store }) => {
      const draft = await store.create('invoice', { name: 'Mission', billingMode: 'services', status: 'Non payé' });
      assert.equal(draft.fileName, 'Brouillon Mission.md');
      const issued = await store.update({ ...draft, data: { ...draft.data, invoiceNumber: 'INV024' } }, draft.token);
      assert.equal(issued.fileName, 'INV024.md');
      assert.equal((await store.list()).length, 1);
      const again = await store.update({ ...issued, data: { ...issued.data, status: 'Payé' } }, issued.token);
      assert.equal(again.fileName, 'INV024.md');
    });

    run('two invoices with the same number get distinct files', async ({ store }) => {
      const a = await store.create('invoice', invoice());
      const b = await store.create('invoice', invoice({ client: 'Autre' }));
      assert.equal(a.fileName, 'INV023.md');
      assert.match(b.fileName, /^INV023 \([0-9a-f]{8}\)\.md$/);
    });

    run('malformed files stay listed, read only, and still carry their number', async ({ store, handWrite }) => {
      await handWrite('invoice', 'INV009.md', 'pas de frontmatter du tout');
      await handWrite('invoice', 'INV010 (copie).md', '---\nname: Cassée\ninvoiceNumber: INV010\n');
      await handWrite('invoice', 'Sans numéro.md', 'Facture INV-0031 retrouvée dans le texte');
      await handWrite('invoice', 'Valeur.md', '---\nname: Mauvais montant\ninvoiceNumber: INV011\namount: beaucoup\n---\n');
      await handWrite('project', 'Projet cassé.md', '---\nname: Projet\n---\n## Mes tarifs\n| a | b |\n|---|---|\n');
      const entries = await store.list();
      assert.equal(entries.length, 5);
      assert.ok(entries.every(entry => entry.problem), JSON.stringify(entries.map(entry => entry.problem)));
      const numbers = entries.filter(entry => entry.kind === 'invoice').map(entry => entry.data.invoiceNumber).sort();
      assert.deepEqual(numbers, ['INV-0031', 'INV009', 'INV010', 'INV011']);
      assert.match(entries.find(entry => entry.data.invoiceNumber === 'INV011')!.problem!, /refusée \(champ : amount\)/);
      for (const entry of entries) {
        await assert.rejects(store.update(entry, entry.token), (error: StoreError) => error.status === 422);
        await assert.rejects(store.trash(entry, entry.token), (error: StoreError) => error.status === 422);
      }
      assert.equal(new Set(entries.map(entry => entry.id)).size, 5);
    });

    run('a missing id gets a stable derived id and nothing is written on read', async ({ store, handWrite, text }) => {
      const fileId = await handWrite('contact', 'Sans id.md', '---\nname: Camille\n---\nNote\n');
      const before = await text(fileId);
      const [entry] = await store.list();
      assert.equal(entry.id, derivedId(fileId));
      assert.equal(entry.problem, undefined);
      assert.equal((await store.list())[0].id, entry.id);
      assert.equal(await text(fileId), before);
      const saved = await store.update({ ...entry, data: { ...entry.data, status: 'Client' } }, entry.token);
      assert.match(await text(saved.fileId), new RegExp(`id: ${entry.id}`));
    });

    run('an invalid id makes the file read only', async ({ store, handWrite }) => {
      await handWrite('contact', 'Mauvais id.md', '---\nid: 123\nname: Camille\n---\n');
      const [entry] = await store.list();
      assert.match(entry.problem!, /Identifiant invalide/);
    });

    run('duplicate ids: the oldest file wins, the copy is read only with its own id', async ({ store, handWrite }) => {
      await handWrite('contact', 'Ancien.md', `---\nid: ${otherId}\nname: Ancien\n---\n`);
      await handWrite('contact', 'Copie.md', `---\nid: ${otherId}\nname: Copie\n---\n`);
      await handWrite('project', 'Autre type.md', `---\nid: ${otherId}\nname: Projet\n---\n`);
      const entries = await store.list();
      const winner = entries.filter(entry => !entry.problem);
      assert.equal(winner.length, 1);
      assert.equal(winner[0].data.name, 'Ancien');
      assert.equal(winner[0].id, otherId);
      assert.equal(entries.filter(entry => entry.problem).length, 2);
      assert.equal(new Set(entries.map(entry => entry.id)).size, 3);
      assert.equal((await store.get(otherId))?.data.name, 'Ancien');
    });

    run('a contact cannot take the id of the profile', async ({ store, handWrite }) => {
      await handWrite('contact', 'Intrus.md', `---\nid: ${billingProfileId}\nname: Intrus\n---\n`);
      const [entry] = await store.list();
      assert.match(entry.problem!, /réservé au profil/);
      const profile = await store.create('profile', { name: 'Vendeur' });
      assert.equal((await store.get(billingProfileId))?.id, profile.id);
      assert.equal((await store.get(billingProfileId))?.kind, 'profile');
    });

    run('a sent invoice edited after sending is read only; status and notes edits stay allowed', async ({ store, handWrite, handEdit, text }) => {
      const sent = withIssuedDigest(invoice());
      const entry = await store.create('invoice', sent);
      assert.equal(entry.problem, undefined);
      const paid = await text(entry.fileId);
      await handEdit(entry.fileId, paid.replace('status: Non payé', 'status: Payé').replace('\n---\n#', '\n---\n#') + '\n');
      assert.equal((await store.get(entry.id))?.problem, undefined);
      assert.equal((await store.get(entry.id))?.data.status, 'Payé');
      await handEdit(entry.fileId, paid.replace('amount: 140.00', 'amount: 150.00').replace('"unitPrice":"70"', '"unitPrice":"75"'));
      const changed = (await store.get(entry.id))!;
      assert.equal(changed.problem, 'Facture modifiée après son envoi');
      assert.equal(changed.data.invoiceNumber, 'INV023');
      await assert.rejects(store.update(changed, changed.token), (error: StoreError) => error.status === 422);
      // Unsent drafts and invoices without a fingerprint are accepted as they are.
      await handWrite('invoice', 'Sans empreinte.md', serializeFile('invoice', { id: otherId, data: invoice({ invoiceNumber: 'INV030' }) }));
      await handWrite('invoice', 'Non envoyée.md', serializeFile('invoice', { id: projectId, data: { ...withIssuedDigest(invoice({ invoiceNumber: 'INV031' })), client: 'Modifié', unsent: 'yes' } }));
      const rest = (await store.list()).filter(item => item.data.invoiceNumber === 'INV030' || item.data.invoiceNumber === 'INV031');
      assert.ok(rest.every(item => !item.problem), JSON.stringify(rest.map(item => item.problem)));
    });

    run('the oldest of two same-number invoices can be told apart by creation time', async ({ store, handWrite }) => {
      await handWrite('invoice', 'INV040.md', serializeFile('invoice', { id: otherId, data: invoice({ invoiceNumber: 'INV040' }) }));
      await handWrite('invoice', 'INV040 (bis).md', serializeFile('invoice', { id: projectId, data: invoice({ invoiceNumber: 'INV040' }) }));
      const entries = await store.list();
      assert.equal(entries.length, 2);
      assert.ok(entries[0].createdTime < entries[1].createdTime || entries[0].createdTime === entries[1].createdTime);
      assert.ok(entries.every(entry => entry.data.invoiceNumber === 'INV040'));
    });

    run('PDFs: create, reuse identical bytes, refuse another file with the same name', async ({ store }) => {
      const first = await store.savePdf('Atelier', 'INV023.pdf', pdf());
      assert.equal(first.sha256, sha256Hex(pdf()));
      assert.deepEqual(await store.savePdf('Atelier', 'INV023.pdf', pdf()), first);
      await assert.rejects(store.savePdf('Atelier', 'INV023.pdf', pdf('autre')), (error: StoreError) => error.status === 409);
      const other = await store.savePdf('Autre dossier', 'INV023.pdf', pdf('autre'));
      assert.notEqual(other.fileId, first.fileId);
      const names = await store.pdfNames();
      assert.deepEqual(names.map(item => `${item.folder}/${item.name}`).sort(), ['Atelier/INV023.pdf', 'Autre dossier/INV023.pdf']);
      assert.equal(names.find(item => item.fileId === first.fileId)?.sha256, first.sha256);
      assert.deepEqual(Array.from(await store.readPdf(first.fileId)), Array.from(pdf()));
    });

    run('PDF replacement targets only the exact file, and only when its sha256 matches', async ({ store }) => {
      const first = await store.savePdf('Atelier', 'INV023.pdf', pdf('v1'));
      const decoy = await store.savePdf('Atelier', 'INV024.pdf', pdf('decoy'));
      await assert.rejects(store.savePdf('Atelier', 'INV023.pdf', pdf('v2'), { fileId: first.fileId, sha256: sha256Hex(pdf('autre')) }), ConflictError);
      await assert.rejects(store.savePdf('Atelier', 'INV023.pdf', pdf('v2'), { fileId: 'inexistant' }), ConflictError);
      const replaced = await store.savePdf('Atelier', 'INV023.pdf', pdf('v2'), { fileId: first.fileId, sha256: first.sha256 });
      assert.equal(replaced.fileId, first.fileId);
      assert.deepEqual(Array.from(await store.readPdf(first.fileId)), Array.from(pdf('v2')));
      assert.deepEqual(Array.from(await store.readPdf(decoy.fileId)), Array.from(pdf('decoy')));
      assert.equal((await store.savePdf('Atelier', 'INV023.pdf', pdf('v3'), first.fileId)).fileId, first.fileId);
    });

    run('PDF checks: magic bytes, size, names', async ({ store }) => {
      await assert.rejects(store.savePdf('Atelier', 'INV1.pdf', new TextEncoder().encode('pas un pdf')), (error: StoreError) => error.status === 400);
      await assert.rejects(store.savePdf('Atelier', 'INV1.pdf', new Uint8Array(0)), (error: StoreError) => error.status === 400);
      const big = new Uint8Array(5 * 1024 * 1024 + 1); big.set(pdf());
      await assert.rejects(store.savePdf('Atelier', 'INV1.pdf', big), (error: StoreError) => error.status === 400);
      for (const [dir, name] of [['..', 'a.pdf'], ['a/b', 'a.pdf'], ['', 'a.pdf'], ['ok', '../a.pdf'], ['ok', 'a.txt'], ['ok', 'a/b.pdf'], ['.', 'a.pdf']]) {
        await assert.rejects(store.savePdf(dir, name, pdf()), (error: StoreError) => error.status === 400, `${dir}|${name}`);
      }
      await assert.rejects(store.readPdf('inconnu'), StoreError);
    });

    run('trashPdf removes exactly that file', async ({ store }) => {
      const a = await store.savePdf('Atelier', 'INV001.pdf', pdf('a'));
      const b = await store.savePdf('Atelier', 'INV002.pdf', pdf('b'));
      await store.trashPdf(a.fileId);
      assert.deepEqual((await store.pdfNames()).map(item => item.fileId), [b.fileId]);
      await assert.rejects(store.trashPdf(a.fileId), StoreError);
    });

    run('a read-me is written with the first record', async ({ store, folder: dir }) => {
      await store.create('project', { name: 'Phoenix' });
      if (dir) assert.match(await readFile(path.join(dir, 'Studio', 'LISEZ-MOI.md'), 'utf8'), /Suivi des factures/);
      else assert.match((store as MemoryStore).readme, /Suivi des factures/);
    });
  });
}

describe('FolderStore only', () => {
  const withDir = async (body: (dir: string, store: FolderStore) => Promise<void>) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'studio-test-'));
    try { await body(dir, new FolderStore(dir)); } finally { await rm(dir, { recursive: true, force: true }); }
  };
  test('nothing is created before the first write', () => withDir(async (dir, store) => {
    assert.deepEqual(await store.list(), []);
    assert.deepEqual(await store.pdfNames(), []);
    assert.deepEqual(await readdir(dir), []);
  }));
  test('the layout uses the French folder names and a readable file name', () => withDir(async (dir, store) => {
    await store.create('project', { name: 'AI / Test' });
    await store.create('expense', { name: 'Domaine', date: '2026-12-01' });
    await store.create('contact', { name: 'Camille' });
    await store.create('invoice', invoice());
    await store.create('gain', { name: 'Traitement allégé', startedAt: '2026-05-02' });
    await store.create('profile', { name: 'Vendeur' });
    await store.savePdf('Atelier', 'INV023.pdf', pdf());
    assert.deepEqual((await readdir(path.join(dir, 'Studio'))).sort(), ['Contacts', 'Dépenses', 'Gains', 'LISEZ-MOI.md', 'Profil.md', 'Projets', 'Suivi des factures']);
    assert.deepEqual(await readdir(path.join(dir, 'Studio', 'Gains')), ['2026-05-02 Traitement allégé.md']);
    assert.deepEqual(await readdir(path.join(dir, 'Studio', 'Projets')), ['AI - Test.md']);
    assert.deepEqual(await readdir(path.join(dir, 'Studio', 'Dépenses')), ['2026-12-01 Domaine.md']);
    assert.deepEqual(await readdir(path.join(dir, 'Studio', 'Suivi des factures')), ['INV023.md']);
    assert.deepEqual(await readdir(path.join(dir, 'Factures', 'Atelier')), ['INV023.pdf']);
  }));
  test('trash moves files to .trash; ids outside the store, links and odd files are refused', () => withDir(async (dir, store) => {
    const project = await store.create('project', { name: 'Phoenix' });
    await store.trash(project, project.token);
    assert.equal((await readdir(path.join(dir, '.trash'))).length, 1);
    const saved = await store.savePdf('Atelier', 'INV001.pdf', pdf());
    for (const id of ['../secret.pdf', 'Factures/../../secret.pdf', '/etc/passwd', 'Studio/Projets/x.md', 'Factures\\x.pdf', 'Factures/Atelier/INV001.txt', 'Factures//INV001.pdf']) {
      await assert.rejects(store.readPdf(id), (error: StoreError) => error.status === 403, id);
      await assert.rejects(store.trashPdf(id), (error: StoreError) => error.status === 403, id);
    }
    await writeFile(path.join(dir, 'secret.pdf'), pdf('secret'));
    await symlink(path.join(dir, 'secret.pdf'), path.join(dir, 'Factures', 'Atelier', 'LIEN.pdf'));
    await assert.rejects(store.readPdf('Factures/Atelier/LIEN.pdf'), (error: StoreError) => error.status === 403);
    await writeFile(path.join(dir, 'Factures', 'Atelier', 'FAUX.pdf'), 'pas un pdf');
    await assert.rejects(store.readPdf('Factures/Atelier/FAUX.pdf'), (error: StoreError) => error.status === 422);
    assert.ok((await store.pdfNames()).every(item => item.name !== 'LIEN.pdf'));
    assert.deepEqual(Array.from(await store.readPdf(saved.fileId)), Array.from(pdf()));
    await mkdir(path.join(dir, 'Studio', 'Projets'), { recursive: true });
    await symlink(path.join(dir, 'secret.pdf'), path.join(dir, 'Studio', 'Projets', 'Lien.md'));
    await writeFile(path.join(dir, 'Studio', 'Projets', 'Binaire.md'), Buffer.from([0xff, 0xfe, 0x00, 0x80]));
    await writeFile(path.join(dir, 'Studio', 'Projets', 'Énorme.md'), `---\nname: Gros\n---\n${'x'.repeat(1_000_001)}`);
    const entries = await store.list();
    assert.deepEqual(entries.map(entry => entry.fileName).sort(), ['Binaire.md', 'Énorme.md']);
    assert.ok(entries.every(entry => entry.problem));
  }));
  test('refused in production and on Vercel', () => {
    const before = { env: process.env.NODE_ENV, vercel: process.env.VERCEL };
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      assert.throws(() => new FolderStore('/tmp/x'));
      assert.throws(() => new MemoryStore());
      (process.env as Record<string, string | undefined>).NODE_ENV = before.env;
      process.env.VERCEL = '1';
      assert.throws(() => new FolderStore('/tmp/x'));
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = before.env;
      if (before.vercel === undefined) delete process.env.VERCEL; else process.env.VERCEL = before.vercel;
    }
  });
});

describe('loadEntries', () => {
  const raw = (fileId: string, name: string, text: string | null, createdTime = '2026-01-01T00:00:00.000Z'): RawFile => ({ fileId, name, kind: 'contact', text, token: sha256Hex(text || ''), createdTime, modifiedTime: createdTime });
  test('handles unreadable content, preset problems and huge files without throwing', () => {
    const entries = loadEntries([raw('a', 'A.md', null), { ...raw('b', 'B.md', 'x'), problem: 'Raccourci refusé' }, raw('c', 'C.md', `---\nname: x\n---\n${'y'.repeat(1_000_001)}`)]);
    assert.equal(entries.length, 3);
    assert.ok(entries.every(entry => entry.problem));
    assert.ok(entries.some(entry => entry.problem === 'Raccourci refusé'));
  });
  test('breaks a tie on creation time by file id', () => {
    const text = `---\nid: ${otherId}\nname: Un\n---\n`;
    const entries = loadEntries([raw('z', 'Z.md', text), raw('a', 'A.md', text)]);
    assert.equal(entries.find(entry => !entry.problem)?.fileId, 'a');
  });
  test('the generated entry text parses back', () => {
    const [entry] = loadEntries([raw('a', 'A.md', serializeFile('contact', { id: otherId, data: { name: 'Camille', notes: '## faux' } }))]);
    assert.equal(entry.data.notes, '## faux');
    assert.equal(parseFile('contact', serializeFile('contact', { id: otherId, data: entry.data })).ok, true);
  });
});
