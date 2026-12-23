import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DriveStore, forgetDriveContents, qString } from '../src/lib/studio-store-drive';
import { AuthError } from '../src/lib/studio-drive-session';
import { ConflictError, StoreError } from '../src/lib/studio-store';
import { serializeFile } from '../src/lib/studio-format';

// A small fake of the Drive v3 REST API. Fictional data only.
type FakeFile = { id: string; name: string; parents: string[]; mimeType: string; bytes: Uint8Array; trashed: boolean; createdTime: string };
const folderMime = 'application/vnd.google-apps.folder';
const md5 = (bytes: Uint8Array) => createHash('md5').update(bytes).digest('hex');
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const pdf = (text = 'a') => new TextEncoder().encode(`%PDF-1.4\n${text}\n%%EOF`);
const text = (value: string) => new TextEncoder().encode(value);

class FakeDrive {
  files = new Map<string, FakeFile>();
  calls: string[] = [];
  pageSize = 1000;
  tokens: string[] = [];
  rejectFirstToken = false;
  private counter = 0;
  constructor(readonly rootId = 'root0001') {
    this.files.set(rootId, { id: rootId, name: 'Racine', parents: ['top'], mimeType: folderMime, bytes: new Uint8Array(), trashed: false, createdTime: '2026-01-01T00:00:00.000Z' });
  }
  add(name: string, parent: string, mimeType: string, bytes: Uint8Array = new Uint8Array(), extra: Partial<FakeFile> = {}) {
    this.counter += 1;
    const id = `id${String(this.counter).padStart(4, '0')}`;
    this.files.set(id, { id, name, parents: [parent], mimeType, bytes, trashed: false, createdTime: `2026-01-01T00:00:${String(this.counter % 60).padStart(2, '0')}.000Z`, ...extra });
    return id;
  }
  folder(name: string, parent: string) { return this.add(name, parent, folderMime); }
  private view(file: FakeFile) {
    const binary = !file.mimeType.startsWith('application/vnd.google-apps.');
    return { id: file.id, name: file.name, parents: file.parents, mimeType: file.mimeType, trashed: file.trashed, createdTime: file.createdTime, modifiedTime: file.createdTime, size: String(file.bytes.length), ...(binary ? { md5Checksum: md5(file.bytes), sha256Checksum: sha(file.bytes) } : {}) };
  }
  private query(q: string): FakeFile[] {
    const parents = [...q.matchAll(/'([^']+)' in parents/g)].map(match => match[1]);
    const name = q.match(/name='((?:[^'\\]|\\.)*)'/)?.[1].replace(/\\(.)/g, '$1');
    const mime = q.match(/mimeType='([^']+)'/)?.[1]; const notMime = q.match(/mimeType!='([^']+)'/)?.[1];
    return [...this.files.values()].filter(file => file.id !== this.rootId && !file.trashed && file.parents.some(parent => parents.includes(parent)) && (name === undefined || file.name === name) && (!mime || file.mimeType === mime) && (!notMime || file.mimeType !== notMime)).sort((a, b) => a.createdTime.localeCompare(b.createdTime) || a.name.localeCompare(b.name));
  }
  fetch = async (input: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input)); const method = init.method || 'GET';
    const auth = (init.headers as Record<string, string>)?.Authorization || '';
    this.calls.push(`${method} ${url.pathname}${url.search.includes('alt=media') ? ' media' : ''}`);
    this.tokens.push(auth);
    if (auth !== 'Bearer good' && auth !== 'Bearer new') return new Response('{}', { status: 401 });
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    const idMatch = url.pathname.match(/\/files\/([^/]+)$/);
    if (url.pathname === '/drive/v3/files' && method === 'GET') {
      const all = this.query(url.searchParams.get('q') || '');
      const start = Number(url.searchParams.get('pageToken') || 0);
      const page = all.slice(start, start + this.pageSize);
      return json({ files: page.map(file => this.view(file)), ...(start + this.pageSize < all.length ? { nextPageToken: String(start + this.pageSize) } : {}) });
    }
    if (url.pathname === '/drive/v3/files' && method === 'POST') {
      const body = JSON.parse(String(init.body));
      return json(this.view(this.files.get(this.add(body.name, body.parents[0], body.mimeType))!));
    }
    if (url.pathname === '/upload/drive/v3/files' && method === 'POST') {
      const raw = Buffer.from(init.body as Buffer).toString('latin1');
      const metadata = JSON.parse(raw.split('\r\n\r\n')[1].split('\r\n--')[0]);
      const content = raw.split('\r\n\r\n').slice(2).join('\r\n\r\n').replace(/\r\n--[^-]+--$/, '');
      return json(this.view(this.files.get(this.add(metadata.name, metadata.parents[0], metadata.mimeType.split(';')[0], Buffer.from(content, 'latin1')))!));
    }
    const file = idMatch ? this.files.get(idMatch[1]) : undefined;
    if (!file) return new Response('{}', { status: 404 });
    if (method === 'GET' && url.searchParams.get('alt') === 'media') return new Response(file.bytes as BodyInit);
    if (method === 'GET') return json(this.view(file));
    if (method === 'PATCH' && url.pathname.startsWith('/upload/')) { file.bytes = init.body as Uint8Array; return json(this.view(file)); }
    if (method === 'PATCH') { const body = JSON.parse(String(init.body)); if (body.trashed) file.trashed = true; if (body.name) file.name = body.name; return json(this.view(file)); }
    return new Response('{}', { status: 400 });
  };
}

let drive: FakeDrive; let studio: string; let projets: string; let factures: string;
const newStore = (token = 'good', refreshed?: () => string) => new DriveStore({ rootId: drive.rootId, getToken: async force => (force && refreshed ? refreshed() : token), fetch: drive.fetch as typeof fetch });
const record = (name: string) => serializeFile('project', { id: crypto.randomUUID(), createdAt: '2026-11-01T10:00:00.000Z', data: { name } });
const refused = (error: unknown) => error instanceof StoreError && error.status === 403;

beforeEach(() => {
  forgetDriveContents();
  drive = new FakeDrive();
  studio = drive.folder('Studio', drive.rootId); projets = drive.folder('Projets', studio);
  factures = drive.folder('Factures', drive.rootId);
});

describe('Drive store', () => {
  test('lists records of the studio folders and reads their text', async () => {
    drive.add('Phoenix.md', projets, 'text/markdown', text(record('Phoenix')));
    drive.add('notes.txt', projets, 'text/plain', text('x'));
    const entries = await newStore().list();
    assert.deepEqual(entries.map(entry => entry.data.name), ['Phoenix']);
    assert.equal(entries[0].kind, 'project'); assert.equal(entries[0].problem, undefined);
  });

  test('follows nextPageToken until the end', async () => {
    drive.pageSize = 2;
    for (let index = 0; index < 5; index += 1) drive.add(`P${index}.md`, projets, 'text/markdown', text(record(`Projet ${index}`)));
    assert.equal((await newStore().list()).length, 5);
    assert.ok(drive.calls.filter(call => call === 'GET /drive/v3/files').length >= 4);
  });

  test('a warm list downloads nothing for unchanged files', async () => {
    drive.add('A.md', projets, 'text/markdown', text(record('A')));
    await newStore().list();
    drive.calls = [];
    await newStore().list();
    assert.equal(drive.calls.filter(call => call.endsWith('media')).length, 0);
  });

  test('a shortcut and a Google document are listed read only', async () => {
    drive.add('Lien.md', projets, 'application/vnd.google-apps.shortcut');
    drive.add('Doc.md', projets, 'application/vnd.google-apps.document');
    const entries = await newStore().list();
    assert.equal(entries.length, 2);
    assert.ok(entries.every(entry => entry.problem));
  });

  test('an empty Drive lists nothing and creates nothing', async () => {
    drive = new FakeDrive();
    assert.deepEqual(await newStore().list(), []);
    assert.equal(drive.calls.some(call => call.startsWith('POST')), false);
  });

  test('create writes the folders, the file and the readme', async () => {
    drive = new FakeDrive();
    const created = await newStore().create('project', { name: 'Motapli' });
    assert.equal(created.fileName, 'Motapli.md');
    const names = [...drive.files.values()].map(file => file.name);
    for (const expected of ['Studio', 'Projets', 'Motapli.md', 'LISEZ-MOI.md']) assert.ok(names.includes(expected), expected);
    assert.equal((await newStore().list()).length, 1);
  });

  test('a gain goes to its own folder, and one added by hand there is read', async () => {
    const created = await newStore().create('gain', { name: 'Traitement simple', projectId: crypto.randomUUID(), startedAt: '2026-05-02' });
    assert.equal(created.fileName, '2026-05-02 Traitement simple.md');
    const gains = [...drive.files.values()].find(file => file.name === 'Gains')!;
    assert.deepEqual(gains.parents, [studio]);
    drive.add('à la main.md', gains.id, 'text/markdown', text(serializeFile('gain', { id: crypto.randomUUID(), data: { name: 'Ajouté dans Drive' } })));
    assert.deepEqual((await newStore().list()).map(entry => [entry.kind, entry.data.name, entry.problem]).sort(), [['gain', 'Ajouté dans Drive', undefined], ['gain', 'Traitement simple', undefined]]);
  });

  test('the guide of the folder is rewritten when its text is old, and only then', async () => {
    const guide = drive.add('LISEZ-MOI.md', studio, 'text/markdown', text('Ancien mode d’emploi'));
    await newStore().create('project', { name: 'Un' });
    assert.match(new TextDecoder().decode(drive.files.get(guide)!.bytes), /## Gains/);
    assert.equal([...drive.files.values()].filter(file => file.name === 'LISEZ-MOI.md').length, 1);
    drive.calls = [];
    await newStore().create('project', { name: 'Deux' });
    assert.equal(drive.calls.some(call => call.startsWith('PATCH')), false);
    drive.files.get(guide)!.mimeType = 'application/vnd.google-apps.document';
    await newStore().create('project', { name: 'Trois' });
    assert.equal(drive.calls.some(call => call.startsWith('PATCH')), false);
  });

  test('update with the live token writes, a stale token gives 409 and writes nothing', async () => {
    const id = drive.add('Phoenix.md', projets, 'text/markdown', text(record('Phoenix')));
    const [entry] = await newStore().list();
    drive.files.get(id)!.bytes = text(record('Changé dans Drive'));
    const changed = drive.files.get(id)!.bytes;
    await assert.rejects(newStore().update({ ...entry, data: { ...entry.data, status: 'Fini' } }, entry.token), (error: unknown) => error instanceof ConflictError && error.status === 409);
    assert.equal(drive.files.get(id)!.bytes, changed);
    const [fresh] = await newStore().list();
    const saved = await newStore().update({ ...fresh, data: { ...fresh.data, status: 'Fini' } }, fresh.token);
    assert.equal(saved.data.status, 'Fini');
  });

  test('the backend compares the token right before it writes, so a Drive edit made during the listing is not overwritten', async () => {
    const id = drive.add('Phoenix.md', projets, 'text/markdown', text(record('Phoenix')));
    const [entry] = await newStore().list();
    const store = newStore();
    const backend = (store as unknown as { backend: { listRecordFiles(): Promise<unknown[]> } }).backend;
    const original = backend.listRecordFiles.bind(backend);
    // A hand edit that lands while the (slow) listing runs.
    const edited = text(record('Corrigé sur le téléphone'));
    backend.listRecordFiles = async () => { const files = await original(); drive.files.get(id)!.bytes = edited; return files; };
    await assert.rejects(store.update({ ...entry, data: { ...entry.data, status: 'Fini' } }, entry.token), (error: unknown) => error instanceof ConflictError);
    assert.equal(drive.files.get(id)!.bytes, edited);
  });

  test('a file trashed in Drive is refused for update and trash', async () => {
    const id = drive.add('Phoenix.md', projets, 'text/markdown', text(record('Phoenix')));
    const [entry] = await newStore().list();
    drive.files.get(id)!.trashed = true;
    await assert.rejects(newStore().update(entry, entry.token), ConflictError);
    await assert.rejects(newStore().trash(entry, entry.token), ConflictError);
  });

  test('trash moves the file to the Drive trash', async () => {
    const id = drive.add('Phoenix.md', projets, 'text/markdown', text(record('Phoenix')));
    const [entry] = await newStore().list();
    await newStore().trash(entry, entry.token);
    assert.equal(drive.files.get(id)!.trashed, true);
  });

  test('a record file outside the studio folders is refused', async () => {
    const outside = drive.folder('Autre', drive.rootId);
    const intruder = drive.add('Secret.md', outside, 'text/markdown', text(record('Secret')));
    const lost = drive.add('Perdu.md', 'elsewhere0001', 'text/markdown', text(record('Perdu')));
    drive.add('A.md', projets, 'text/markdown', text(record('A')));
    const [entry] = await newStore().list();
    for (const fileId of [intruder, lost]) {
      await assert.rejects(newStore().update({ ...entry, fileId }, entry.token), refused);
      await assert.rejects(newStore().trash({ ...entry, fileId }, entry.token), refused);
    }
    assert.equal(drive.files.get(intruder)!.trashed, false);
  });

  test('an id with odd characters never reaches Drive, and q strings are escaped', async () => {
    drive.add('A.md', projets, 'text/markdown', text(record('A')));
    const [entry] = await newStore().list();
    await assert.rejects(newStore().update({ ...entry, fileId: "x' or '1'='1" }, entry.token), refused);
    assert.equal(qString("a'b\\c"), "'a\\'b\\\\c'");
  });
});

describe('Drive PDFs', () => {
  test('lists PDFs of the client folders with their sha256', async () => {
    const atelier = drive.folder('Atelier', factures);
    drive.add('INV001.pdf', atelier, 'application/pdf', pdf('1'));
    drive.add('INV002.pdf', factures, 'application/pdf', pdf('2'));
    drive.add('notes.txt', atelier, 'text/plain', text('x'));
    const names = await newStore().pdfNames();
    assert.deepEqual(names.map(item => `${item.folder}/${item.name}`).sort(), ['/INV002.pdf', 'Atelier/INV001.pdf']);
    assert.equal(names.find(item => item.name === 'INV001.pdf')!.sha256, sha(pdf('1')));
  });

  test('saves a new PDF in the client folder, created when missing', async () => {
    const saved = await newStore().savePdf('Atelier', 'INV023.pdf', pdf('x'));
    const file = drive.files.get(saved.fileId)!;
    assert.equal(file.mimeType, 'application/pdf');
    assert.equal(drive.files.get(file.parents[0])!.name, 'Atelier');
    assert.equal(saved.sha256, sha(pdf('x')));
  });

  test('same name with other bytes gives 409, same bytes reuse the file', async () => {
    const atelier = drive.folder('Atelier', factures);
    const existing = drive.add('INV023.pdf', atelier, 'application/pdf', pdf('a'));
    await assert.rejects(newStore().savePdf('Atelier', 'INV023.pdf', pdf('b')), ConflictError);
    assert.equal((await newStore().savePdf('Atelier', 'INV023.pdf', pdf('a'))).fileId, existing);
    assert.deepEqual(drive.files.get(existing)!.bytes, pdf('a'));
  });

  test('replaces only the exact file whose sha256 matches', async () => {
    const atelier = drive.folder('Atelier', factures);
    const mine = drive.add('INV023.pdf', atelier, 'application/pdf', pdf('a'));
    const other = drive.add('INV024.pdf', atelier, 'application/pdf', pdf('o'));
    await assert.rejects(newStore().savePdf('Atelier', 'INV023.pdf', pdf('b'), { fileId: mine, sha256: sha(pdf('zzz')) }), ConflictError);
    assert.deepEqual(drive.files.get(mine)!.bytes, pdf('a'));
    await newStore().savePdf('Atelier', 'INV023.pdf', pdf('b'), { fileId: mine, sha256: sha(pdf('a')) });
    assert.deepEqual(drive.files.get(mine)!.bytes, pdf('b'));
    assert.deepEqual(drive.files.get(other)!.bytes, pdf('o'));
  });

  test('refuses a name that tries to leave the folder, and bytes that are not a PDF', async () => {
    await assert.rejects(newStore().savePdf('..', 'INV023.pdf', pdf()), StoreError);
    await assert.rejects(newStore().savePdf('Atelier', '../INV023.pdf', pdf()), StoreError);
    await assert.rejects(newStore().savePdf('Atelier', 'INV023.pdf', text('pas un pdf')), StoreError);
  });

  test('reads a PDF of the invoices folder and refuses one outside', async () => {
    const atelier = drive.folder('Atelier', factures);
    const inside = drive.add('INV001.pdf', atelier, 'application/pdf', pdf('1'));
    const elsewhere = drive.folder('Perso', drive.rootId);
    const outside = drive.add('Contrat.pdf', elsewhere, 'application/pdf', pdf('2'));
    const stranger = drive.add('Ailleurs.pdf', 'elsewhere0001', 'application/pdf', pdf('3'));
    assert.deepEqual(await newStore().readPdf(inside), pdf('1'));
    for (const id of [outside, stranger]) await assert.rejects(newStore().readPdf(id), refused);
    await assert.rejects(newStore().trashPdf(outside), refused);
    assert.equal(drive.files.get(outside)!.trashed, false);
  });

  test('refuses a PDF that is too deep, too big, of another type or trashed', async () => {
    const atelier = drive.folder('Atelier', factures); const deep = drive.folder('Archives', atelier);
    const nested = drive.add('INV001.pdf', deep, 'application/pdf', pdf('1'));
    const notPdf = drive.add('INV002.pdf', atelier, 'text/plain', text('x'));
    const big = drive.add('INV003.pdf', atelier, 'application/pdf', new Uint8Array(5 * 1024 * 1024 + 1));
    const gone = drive.add('INV004.pdf', atelier, 'application/pdf', pdf('4'), { trashed: true });
    for (const id of [nested, notPdf, big]) await assert.rejects(newStore().readPdf(id), StoreError);
    await assert.rejects(newStore().readPdf(gone), ConflictError);
  });

  test('a shortcut in the invoices folder is not read', async () => {
    const link = drive.add('INV001.pdf', factures, 'application/vnd.google-apps.shortcut');
    await assert.rejects(newStore().readPdf(link), StoreError);
  });

  test('trashPdf trashes exactly that file', async () => {
    const atelier = drive.folder('Atelier', factures);
    const mine = drive.add('INV023.pdf', atelier, 'application/pdf', pdf('a'));
    const other = drive.add('INV022.pdf', atelier, 'application/pdf', pdf('o'));
    await newStore().trashPdf(mine);
    assert.equal(drive.files.get(mine)!.trashed, true); assert.equal(drive.files.get(other)!.trashed, false);
  });
});

describe('Drive tokens', () => {
  test('a 401 asks for a fresh token once and retries', async () => {
    drive.add('A.md', projets, 'text/markdown', text(record('A')));
    const entries = await newStore('old', () => 'new').list();
    assert.equal(entries.length, 1);
    assert.ok(drive.tokens.includes('Bearer new'));
  });

  test('a 401 that survives the refresh is an AuthError', async () => {
    await assert.rejects(newStore('bad', () => 'bad').list(), (error: unknown) => error instanceof AuthError && error.status === 401);
  });

  test('without a root folder the store refuses to start', () => {
    assert.throws(() => new DriveStore({ rootId: '', getToken: async () => 'x' }), StoreError);
  });
});

describe('Drive refusals', () => {
  const refusal = (status: number, reason: string) => new Response(JSON.stringify({ error: { errors: [{ reason }], code: status } }), { status });
  /** A store whose first answers are the given ones (null: the network fails), then the fake Drive. */
  const flaky = (answers: (Response | null)[], only?: string) => {
    const waits: number[] = []; let sent = 0;
    const store = new DriveStore({
      rootId: drive.rootId, getToken: async () => 'good', wait: async ms => { waits.push(ms); },
      fetch: (async (url: string, init?: RequestInit) => {
        if ((!only || (init?.method || 'GET') === only) && answers.length) { sent += 1; const answer = answers.shift(); if (!answer) throw new Error('down'); return answer; }
        return drive.fetch(url, init);
      }) as typeof fetch,
    });
    return { store, waits, sent: () => sent };
  };

  test('a read waits and tries again when Drive is busy, starting or failing', async () => {
    drive.add('A.md', projets, 'text/markdown', text(record('A')));
    const { store, waits } = flaky([refusal(403, 'userRateLimitExceeded'), refusal(403, 'accessNotConfigured'), null]);
    assert.equal((await store.list()).length, 1);
    assert.deepEqual(waits, [500, 1500, 3000]);
  });

  test('it gives up after three retries, and a real refusal is not retried', async () => {
    const busy = flaky(Array.from({ length: 4 }, () => refusal(429, 'rateLimitExceeded')));
    await assert.rejects(busy.store.list(), (error: unknown) => error instanceof StoreError && error.status === 503);
    assert.equal(busy.waits.length, 3);
    const closed = flaky([refusal(403, 'insufficientFilePermissions')]);
    await assert.rejects(closed.store.list(), refused);
    assert.equal(closed.waits.length, 0);
  });

  test('a creation is sent again only when Drive refused it for load, never after a server error', async () => {
    const limited = flaky([refusal(403, 'rateLimitExceeded')], 'POST');
    await limited.store.create('project', { name: 'Un' });
    assert.equal((await newStore().list()).length, 1);
    const broken = flaky([refusal(500, 'backendError')], 'POST');
    await assert.rejects(broken.store.create('project', { name: 'Deux' }), (error: unknown) => error instanceof StoreError && error.status === 502);
    assert.equal(broken.sent(), 1);
  });
});
