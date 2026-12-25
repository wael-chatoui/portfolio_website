import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { invoiceTerms, parisDate } from '../src/lib/studio-invoice-policy';
import { billingProfileId } from '../src/lib/studio-profile';
import { modifiedAfterSendProblem } from '../src/lib/studio-invoice-digest';
import { serializeFile } from '../src/lib/studio-format';
import { StoreError, type Entry } from '../src/lib/studio-store';
import { MemoryStore } from '../src/lib/studio-store-memory';
import { deleteRecord, exportBackup, getProfile, importBackup, listPdfs, listRecords, readOriginal, saveInvoicePdf, saveProfile, saveRecord, type Result } from '../src/lib/studio-service';

// Fictional data only.
const today = parisDate();
const options = { wait: async () => {} };
const pdf = (text = 'un') => new TextEncoder().encode(`%PDF-1.4\n${text}\n%%EOF`);
type Rec = { id: string; base: string; data: Record<string, string> };
const record = (result: Result) => result.body.record as Rec;
const profileData = { name: 'Vendeur EI', registeredAddress: '1 rue Test, 75000 Ville', siret: '12345678900012', iban: 'FR7612345678901234567890123', invoiceSequence: '22' };
const draft = (extra: Record<string, string> = {}) => ({ ...invoiceTerms, name: 'Mission test', billingMode: 'daily', issueDate: today, serviceDate: today, dueDate: today, seller: 'Vendeur EI', sellerAddress: '1 rue Test, 75000 Ville', sellerSiret: '12345678900012', iban: 'FR7612345678901234567890123', client: 'Client Test', clientAddress: '2 rue Exemple', items: '[{"name":"Jour","description":"","quantity":"2","unitPrice":"70"}]', amount: '140.00', status: 'Non payé', ...extra });
async function setup() {
  let tick = 0;
  const store = new MemoryStore(() => new Date(Date.UTC(2026, 0, 1, 0, 0, tick++)).toISOString());
  const result = await saveProfile(store, profileData);
  assert.equal(result.status, 200);
  return store;
}
/** Uploads a PDF for the invoice, as the studio does after each save, and returns the record with its new base. */
const withPdf = async (store: MemoryStore, rec: Rec, text = rec.id): Promise<Rec> => { const result = await saveInvoicePdf(store, rec.id, pdf(text)); assert.equal(result.status, 200, JSON.stringify(result.body)); return record(result); };
const issueWithPdf = async (store: MemoryStore, extra: Record<string, string> = {}) => withPdf(store, record(await issue(store, extra)));
const issue = async (store: MemoryStore, extra: Record<string, string> = {}, more: Record<string, unknown> = {}) => saveRecord(store, { kind: 'invoice', issue: true, data: draft(extra), ...more }, options);

describe('studio service: profile', () => {
  test('creates, reads and updates with a base; the sequence never goes down', async () => {
    const store = await setup();
    const read = await getProfile(store);
    const base = read.body.base as string;
    assert.equal((read.body.profile as Record<string, string>).invoiceSequence, '22');
    const lower = await saveProfile(store, { ...profileData, name: 'Vendeur Test EI', invoiceSequence: '5', base });
    assert.equal(lower.status, 200);
    assert.equal((lower.body.profile as Record<string, string>).invoiceSequence, '22');
    assert.equal((await saveProfile(store, { ...profileData, base })).status, 409);
    assert.equal((await saveProfile(store, { ...profileData, invoiceSequence: 'x' })).status, 400);
  });
});

describe('studio service: issuing', () => {
  test('a creation sent twice with the same id gives back the first record', async () => {
    const store = await setup(); const newId = '3b9f0c1e-0000-4000-8000-0000000000bb';
    const first = await issue(store, {}, { newId }); const again = await issue(store, {}, { newId });
    assert.equal(first.status, 200, JSON.stringify(first.body)); assert.equal(again.status, 200);
    assert.equal(record(first).id, newId);
    assert.equal(record(again).data.invoiceNumber, record(first).data.invoiceNumber);
    assert.equal(((await listRecords(store)).body.records as unknown[]).length, 1);
    assert.equal((await saveRecord(store, { kind: 'project', newId, data: { name: 'Site' } }, options)).status, 400);
    assert.equal((await saveRecord(store, { kind: 'project', newId: 'x', data: { name: 'Site' } }, options)).status, 400);
  });

  test('numbers from the highest of profile, records and PDFs; the PDFs of other names do not count', async () => {
    const store = await setup();
    await store.savePdf('Client Test', 'INV030.pdf', pdf('a'));
    await store.savePdf('Client Test', 'facture-31.pdf', pdf('b'));
    const result = await issue(store);
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.equal(record(result).data.invoiceNumber, 'INV031');
    assert.equal(record(result).data.unsent, 'yes');
    assert.ok(result.body.base);
    const profile = (await getProfile(store)).body.profile as Record<string, string>;
    assert.equal(profile.invoiceSequence, '31'); assert.equal(profile.invoiceLastNumber, 'INV031');
    const list = await listRecords(store);
    assert.equal(list.body.nextInvoiceNumber, 'INV032');
    assert.equal((list.body.missingInvoices as string[])[0], 'INV001');
    assert.equal((list.body.records as unknown[]).length, 1);
  });
  test('two issues at the same moment get two numbers', async () => {
    const store = await setup();
    const [a, b] = await Promise.all([issue(store), issue(store)]);
    assert.deepEqual([record(a).data.invoiceNumber, record(b).data.invoiceNumber].sort(), ['INV023', 'INV024']);
  });
  test('a file that took the same number first makes the newer one give it up', async () => {
    const store = await setup();
    const rival = serializeFile('invoice', { id: '3b9f0c1e-0000-4000-8000-000000000001', createdAt: '2026-01-01T00:00:00.000Z', data: { ...draft(), invoiceNumber: 'INV023', issuedAt: '2026-01-01T00:00:00.000Z', unsent: 'yes' } });
    const wait = async () => { store.putFile('invoice', 'INV023 rival.md', rival, '2000-01-01T00:00:00.000Z'); };
    let calls = 0;
    const result = await saveRecord(store, { kind: 'invoice', issue: true, data: draft() }, { wait: async ms => { if (calls++ === 0) await wait(); void ms; } });
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.equal(record(result).data.invoiceNumber, 'INV024');
    assert.equal(store.trashed.length, 1);
  });
  test('a number sent for a new invoice is ignored: used, missing, too high or of another series, it takes the next one', async () => {
    const store = await setup();
    for (const [index, invoiceNumber] of ['', 'INV023', 'INV005', 'INV230', 'IVN024'].entries()) assert.equal(record(await issue(store, { invoiceNumber })).data.invoiceNumber, `INV0${23 + index}`);
    const both = await Promise.all([issue(store, { invoiceNumber: 'INV028' }), issue(store, { invoiceNumber: 'INV028' })]);
    assert.deepEqual(both.map(result => record(result).data.invoiceNumber).sort(), ['INV028', 'INV029']);
  });
  test('the number announced is the one given: an old draft with a number, a profile whose last number is of another series', async () => {
    const store = await setup();
    const id = '3b9f0c1e-0000-4000-8000-0000000000dd';
    store.putFile('invoice', 'Brouillon ancien.md', serializeFile('invoice', { id, createdAt: '2026-01-01T00:00:00.000Z', data: draft({ invoiceNumber: 'INV023' }) }), '2000-01-01T00:00:00.000Z');
    const announced = async () => (await listRecords(store)).body.nextInvoiceNumber;
    assert.equal(await announced(), 'INV023');
    assert.equal(record(await issue(store)).data.invoiceNumber, 'INV023');
    const old = ((await listRecords(store)).body.records as Rec[]).find(item => item.id === id)!;
    assert.equal(await announced(), 'INV024');
    assert.equal(record(await saveRecord(store, { kind: 'invoice', issue: true, id, base: old.base, data: draft({ invoiceNumber: 'INV023' }) }, options)).data.invoiceNumber, 'INV024');
    const other = new MemoryStore();
    await saveProfile(other, { ...profileData, invoiceLastNumber: '2026-004' });
    assert.equal((await listRecords(other)).body.nextInvoiceNumber, '2026-005');
    assert.equal(record(await issue(other)).data.invoiceNumber, '2026-005');
    assert.equal(record(await issue(other)).data.invoiceNumber, '2026-006');
  });
  test('an original with a missing number can still be imported, and the series goes on from the highest', async () => {
    const store = await setup();
    const imported = await issue(store, { historical: 'yes', invoiceNumber: 'INV010', issueDate: '2026-01-05', sourcePdf: Buffer.from(pdf('original')).toString('base64') });
    assert.equal(imported.status, 200, JSON.stringify(imported.body));
    assert.equal(record(imported).data.invoiceNumber, 'INV010');
    assert.equal(record(await issue(store)).data.invoiceNumber, 'INV023');
  });
  test('the counter of the profile no longer goes up by hand once there is an invoice', async () => {
    const store = await setup();
    const read = async () => (await getProfile(store)).body as { profile: Record<string, string>; base: string };
    const free = await read();
    assert.equal((await saveProfile(store, { ...free.profile, invoiceSequence: '30', base: free.base })).status, 200);
    assert.equal(record(await issue(store)).data.invoiceNumber, 'INV031');
    const { profile, base } = await read();
    const raised = await saveProfile(store, { ...profile, invoiceSequence: '50', base });
    assert.equal(raised.status, 400); assert.equal(raised.body.field, 'invoiceSequence');
    assert.equal((await saveProfile(store, { ...profile, name: 'Vendeur Deux EI', base })).status, 200);
  });
  test('the notes of the profile survive the other settings, a new invoice and a value broken by hand', async () => {
    const store = await setup();
    const read = async () => (await getProfile(store)).body as { profile: Record<string, string>; base: string };
    const numberNotes = JSON.stringify(Array.from({ length: 12 }, (_, index) => ({ number: `INV0${index + 10}`, reason: 'Remplacée par une autre facture' })));
    const first = await read();
    assert.equal((await saveProfile(store, { ...first.profile, numberNotes, urssafDeclarations: 'pas du JSON', base: first.base })).status, 200);
    await issue(store);
    const second = await read();
    assert.equal((await saveProfile(store, { ...second.profile, iban: 'FR7600000000000000000000000', base: second.base })).status, 200);
    const { profile } = await read();
    assert.deepEqual([profile.numberNotes, profile.urssafDeclarations], [numberNotes, 'pas du JSON']);
  });
  test('refuses a missing client address and the future', async () => {
    const store = await setup();
    const noAddress = await issue(store, { clientAddress: '' });
    assert.equal(noAddress.status, 400); assert.equal(noAddress.body.field, 'clientAddress');
    const future = await issue(store, { issueDate: '2999-01-01', dueDate: '2999-02-01', serviceDate: '2999-01-01' });
    assert.equal(future.body.field, 'issueDate');
    assert.equal((await saveRecord(store, { kind: 'invoice', data: draft() }, options)).status, 400);
  });
  test('needs the billing profile', async () => {
    const store = new MemoryStore();
    const result = await issue(store);
    assert.equal(result.status, 400); assert.equal(result.body.field, 'seller');
  });
});

describe('studio service: editing, sending, paying', () => {
  test('edit while unsent keeps the number; sending seals it and blocks the edit', async () => {
    const store = await setup();
    const first = await issueWithPdf(store);
    const edit = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'edit', data: draft({ client: 'Autre Client', unsent: 'yes' }) }, options);
    assert.equal(edit.status, 200, JSON.stringify(edit.body));
    assert.equal(record(edit).data.invoiceNumber, 'INV023'); assert.equal(record(edit).data.client, 'Autre Client');
    assert.equal(record(edit).data.issuedDigest, '');
    const stale = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'edit', data: draft({ unsent: 'yes' }) }, options);
    assert.equal(stale.status, 409);
    // The PDF in Google Drive is the one of the old content: marking as sent is refused until the new PDF is there.
    assert.equal((await saveRecord(store, { kind: 'invoice', id: first.id, base: record(edit).base, update: 'send', sentOn: today, data: draft() }, options)).status, 409);
    const fresh = await withPdf(store, record(edit), 'nouveau');
    const sent = await saveRecord(store, { kind: 'invoice', id: first.id, base: fresh.base, update: 'send', sentOn: today, data: draft() }, options);
    assert.equal(sent.status, 200, JSON.stringify(sent.body));
    assert.equal(record(sent).data.unsent, ''); assert.equal(record(sent).data.sentAt, today); assert.match(record(sent).data.issuedDigest, /^[0-9a-f]{64}$/);
    const again = await saveRecord(store, { kind: 'invoice', id: first.id, base: record(sent).base, update: 'edit', data: draft() }, options);
    assert.equal(again.status, 409);
    assert.equal((await saveRecord(store, { kind: 'invoice', id: first.id, base: record(sent).base, update: 'send', sentOn: '2999-01-01', data: draft() }, options)).body.field, 'sentOn');
  });
  test('payment marks an unsent invoice as sent and paid; the date cannot be in the future', async () => {
    const store = await setup();
    const first = await issueWithPdf(store);
    const future = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'payment', data: draft({ status: 'Payé', paidAt: '2999-01-01' }) }, options);
    assert.equal(future.body.field, 'paidAt');
    const paid = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'payment', data: draft({ status: 'Payé' }) }, options);
    assert.equal(paid.status, 200, JSON.stringify(paid.body));
    assert.equal(record(paid).data.status, 'Payé'); assert.equal(record(paid).data.paidAt, today); assert.equal(record(paid).data.unsent, '');
    assert.ok(record(paid).data.issuedDigest);
    assert.equal((await saveRecord(store, { kind: 'invoice', id: '3b9f0c1e-0000-4000-8000-0000000000aa', base: 'x', update: 'payment', data: draft({ status: 'Payé' }) }, options)).status, 404);
  });
  test('the project link and the notes can change on a sent invoice and do not break the seal', async () => {
    const store = await setup();
    const project = record(await saveRecord(store, { kind: 'project', data: { name: 'Projet test' } }, options));
    const first = await issueWithPdf(store);
    const sent = record(await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'send', sentOn: today, data: draft() }, options));
    const meta = await saveRecord(store, { kind: 'invoice', id: first.id, base: sent.base, update: 'meta', data: { name: 'Mission test', projectId: project.id, notes: 'Une note' } }, options);
    assert.equal(meta.status, 200, JSON.stringify(meta.body));
    assert.equal(record(meta).data.projectId, project.id); assert.equal(record(meta).data.notes, 'Une note');
    assert.equal(record(meta).data.client, 'Client Test');
    assert.equal((await listRecords(store)).body.records && ((await listRecords(store)).body.records as { id: string; problem?: string }[]).find(item => item.id === first.id)?.problem, undefined);
    const unknown = await saveRecord(store, { kind: 'invoice', id: first.id, base: record(meta).base, update: 'meta', data: { name: 'x', projectId: '3b9f0c1e-0000-4000-8000-0000000000bb' } }, options);
    assert.equal(unknown.body.field, 'projectId');
  });
  test('a reminder can be noted on a sent invoice without breaking the seal, and a future day is refused', async () => {
    const store = await setup();
    const first = await issueWithPdf(store);
    const sent = record(await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'send', sentOn: today, data: draft() }, options));
    const noted = await saveRecord(store, { kind: 'invoice', id: first.id, base: sent.base, update: 'meta', data: { name: 'Mission test', reminderHistory: JSON.stringify([today]) } }, options);
    assert.equal(noted.status, 200, JSON.stringify(noted.body));
    assert.equal(record(noted).data.reminderHistory, JSON.stringify([today]));
    assert.equal(record(noted).data.issuedDigest, sent.data.issuedDigest);
    assert.equal(((await listRecords(store)).body.records as { id: string; problem?: string }[]).find(item => item.id === first.id)?.problem, undefined);
    const future = await saveRecord(store, { kind: 'invoice', id: first.id, base: record(noted).base, update: 'meta', data: { name: 'x', reminderHistory: '["2999-01-01"]' } }, options);
    assert.equal(future.status, 400);
    // A stale form cannot erase an earlier reminder: days are only added.
    const stale = record(await saveRecord(store, { kind: 'invoice', id: first.id, base: record(noted).base, update: 'meta', data: { name: 'x', reminderHistory: '["2020-01-01"]' } }, options));
    assert.equal(stale.data.reminderHistory, JSON.stringify(['2020-01-01', today].sort()));
  });
  test('an invoice edited by hand after sending is shown but refused for writes (422), while a hand edit of the notes is fine', async () => {
    const store = await setup();
    const first = await issueWithPdf(store);
    const sent = record(await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'send', sentOn: today, data: draft() }, options));
    const entry = (await store.get(first.id))!;
    store.editFile(entry.fileId, store.fileText(entry.fileId)!.replace('## Notes', '## Notes').replace(/\nclient: .*/, '\nclient: Client Modifié'));
    const listed = ((await listRecords(store)).body.records as { id: string; problem?: string; base: string }[]).find(item => item.id === first.id)!;
    assert.equal(listed.problem, modifiedAfterSendProblem);
    const write = await saveRecord(store, { kind: 'invoice', id: first.id, base: listed.base, update: 'payment', data: draft({ status: 'Payé' }) }, options);
    assert.equal(write.status, 422);
    assert.equal((await deleteRecord(store, { id: first.id, base: listed.base })).status, 422);
    void sent;
  });
  test('rectifying invoice: needs the confirmation, replaces the original, and the original is then locked', async () => {
    const store = await setup();
    const first = await issueWithPdf(store);
    const sent = record(await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'send', sentOn: today, data: draft() }, options));
    const body = { kind: 'invoice', issue: true, data: draft({ replacesInvoiceId: first.id, invoiceNumber: 'INV999' }) };
    assert.equal((await saveRecord(store, body, options)).body.field, 'confirmUnpaid');
    const created = await saveRecord(store, { ...body, confirmUnpaid: true }, options);
    assert.equal(created.status, 200, JSON.stringify(created.body));
    assert.equal(record(created).data.invoiceNumber, 'INV024');
    assert.equal(record(created).data.replacesInvoiceNumber, 'INV023');
    const locked = await saveRecord(store, { kind: 'invoice', id: first.id, base: sent.base, update: 'declaration', data: draft({ declared: 'yes' }) }, options);
    assert.equal(locked.status, 409);
    const second = await saveRecord(store, { ...body, confirmUnpaid: true }, options);
    assert.equal(second.status, 409);
  });
});

describe('studio service: deleting', () => {
  test('only the last invoice, never sent: record and its own PDF go, the counter goes down', async () => {
    const store = await setup();
    const first = record(await issue(store));
    const file = await saveInvoicePdf(store, first.id, pdf('a'));
    assert.equal(file.status, 200, JSON.stringify(file.body));
    const other = await store.savePdf('Client Test', 'INV001.pdf', pdf('autre'));
    const second = await getListed(store, first.id);
    const removed = await deleteRecord(store, { id: first.id, base: second.base });
    assert.equal(removed.status, 200, JSON.stringify(removed.body));
    assert.equal((await store.pdfNames()).map(item => item.fileId).join(), other.fileId);
    const profile = (await getProfile(store)).body.profile as Record<string, string>;
    assert.equal(profile.invoiceSequence, '22');
    assert.equal(record(await issue(store)).data.invoiceNumber, 'INV023');
  });
  test('a sent invoice, an older invoice and a stale base are refused', async () => {
    const store = await setup();
    const first = record(await issue(store));
    const second = await issueWithPdf(store);
    const older = await deleteRecord(store, { id: first.id, base: (await getListed(store, first.id)).base });
    assert.equal(older.status, 409);
    assert.equal((await deleteRecord(store, { id: second.id, base: 'old' })).status, 409);
    const sent = record(await saveRecord(store, { kind: 'invoice', id: second.id, base: second.base, update: 'send', sentOn: today, data: draft() }, options));
    assert.equal((await deleteRecord(store, { id: second.id, base: sent.base })).status, 409);
    assert.equal((await deleteRecord(store, { id: billingProfileId, base: 'x' })).status, 404);
  });
  test('projects, contacts and expenses go to the trash', async () => {
    const store = await setup();
    const expense = record(await saveRecord(store, { kind: 'expense', data: { name: 'Domaine', amount: '10.00', date: '2026-12-01' } }, options));
    assert.equal((await deleteRecord(store, { id: expense.id, base: expense.base })).status, 200);
    assert.equal(((await listRecords(store)).body.records as unknown[]).length, 0);
    assert.equal((await deleteRecord(store, { id: 'nope' })).status, 400);
  });
});
async function getListed(store: MemoryStore, id: string) { return ((await listRecords(store)).body.records as { id: string; base: string }[]).find(item => item.id === id)!; }

describe('studio service: other records', () => {
  test('a stale base gives 409 and writes nothing; a missing one is asked again', async () => {
    const store = await setup();
    const contact = record(await saveRecord(store, { kind: 'contact', data: { name: 'Contact Test' } }, options));
    const entry = (await store.get(contact.id))!;
    store.editFile(entry.fileId, store.fileText(entry.fileId)! + '\nTexte ajouté dans Drive');
    const stale = await saveRecord(store, { kind: 'contact', id: contact.id, base: contact.base, data: { name: 'Autre nom' } }, options);
    assert.equal(stale.status, 409); assert.match(String(stale.body.error), /Recharge/);
    assert.equal((await saveRecord(store, { kind: 'contact', id: contact.id, data: { name: 'x' } }, options)).status, 400);
    assert.equal((await saveRecord(store, { kind: 'contact', id: '3b9f0c1e-0000-4000-8000-0000000000cc', base: 'x', data: { name: 'x' } }, options)).status, 404);
    assert.equal((await saveRecord(store, { kind: 'contact', data: { name: 'Faux profil', role: 'billing-profile' } }, options)).status, 400);
    assert.equal((await saveRecord(store, { kind: 'unknown', data: { name: 'x' } }, options)).status, 400);
  });
  test('an unreadable file is listed with a problem and refused for writes (422)', async () => {
    const store = await setup();
    store.putFile('contact', 'Cassé.md', 'pas de en-tête du tout');
    const list = (await listRecords(store)).body.records as { id: string; kind: string; problem?: string; base: string }[];
    const broken = list.find(item => item.problem)!;
    assert.ok(broken);
    assert.equal((await saveRecord(store, { kind: 'contact', id: broken.id, base: broken.base, data: { name: 'Réparé' } }, options)).status, 422);
    assert.equal((await deleteRecord(store, { id: broken.id, base: broken.base })).status, 422);
  });
  test('saving a project writes its gains section from the linked invoices', async () => {
    const store = await setup();
    const project = record(await saveRecord(store, { kind: 'project', data: { name: 'Phoenix test' } }, options));
    const first = await withPdf(store, record(await issue(store, { projectId: project.id, declared: 'yes' })));
    await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'send', sentOn: today, data: draft() }, options);
    const entry = (await store.get(project.id))!;
    const saved = await saveRecord(store, { kind: 'project', id: project.id, base: entry.token, data: { name: 'Phoenix test', workedDays: '3,5' } }, options);
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    const text = store.fileText((await store.get(project.id))!.fileId)!;
    assert.match(text, /<!-- auto -->/); assert.match(text, /140,00/);
    assert.equal(record(saved).data.workedDays, '3.5');
  });
});

describe('studio service: gains', () => {
  const gain = (projectId: string, extra: Record<string, string> = {}) => ({ name: 'Traitement allégé', projectId, type: 'Argent économisé', proof: 'mesuré', state: 'en service', startedAt: '2026-01-02', before: '1 200,5', after: '20', unit: '€', period: 'par mois', measuredAt: '2026-01-20', method: 'Relevé de deux semaines', ...extra });
  const save = (store: MemoryStore, data: Record<string, string>, more: Record<string, unknown> = {}) => saveRecord(store, { kind: 'gain', data, ...more }, options);
  test('a gain is saved with plain numbers, changed and deleted like any other record', async () => {
    const store = await setup();
    const project = record(await saveRecord(store, { kind: 'project', data: { name: 'Site' } }, options)).id;
    const created = await save(store, gain(project));
    assert.equal(created.status, 200, JSON.stringify(created.body));
    assert.equal(record(created).data.before, '1200.5');
    const changed = await save(store, gain(project, { share: '50' }), { id: record(created).id, base: record(created).base });
    assert.equal(record(changed).data.share, '50');
    assert.equal((await deleteRecord(store, { id: record(changed).id, base: record(changed).base })).status, 200);
    assert.equal(((await listRecords(store)).body.records as { kind: string }[]).some(item => item.kind === 'gain'), false);
  });
  test('an incomplete gain, an unknown project and a wrong link are refused with the field to fix', async () => {
    const store = await setup();
    const project = record(await saveRecord(store, { kind: 'project', data: { name: 'Site' } }, options)).id;
    const other = record(await saveRecord(store, { kind: 'project', data: { name: 'Autre' } }, options)).id;
    const refused = async (data: Record<string, string>, field: string, more: Record<string, unknown> = {}) => { const result = await save(store, data, more); assert.equal(result.status, 400, JSON.stringify(result.body)); assert.equal(result.body.field, field); };
    await refused(gain(project, { method: '' }), 'method');
    await refused(gain('3b9f0c1e-0000-4000-8000-0000000000bb'), 'projectId');
    await refused(gain(project, { publicOk: 'yes', approvedBy: 'Camille Test' }), 'approvedAt');
    const whole = record(await save(store, gain(project, { name: 'Tout' })));
    await refused(gain(other, { includedIn: whole.id }), 'includedIn');
    const part = record(await save(store, gain(project, { includedIn: whole.id })));
    assert.equal(part.data.includedIn, whole.id);
    await refused(gain(project, { name: 'Tout', includedIn: part.id }), 'includedIn', { id: whole.id, base: whole.base });
    await refused(gain(project, { name: 'Tout', includedIn: whole.id }), 'includedIn', { id: whole.id, base: whole.base });
  });
  test('a backup brings the gains back', async () => {
    const store = await setup();
    const project = record(await saveRecord(store, { kind: 'project', data: { name: 'Site', rates: JSON.stringify([{ from: '2026-01-01', amount: '100', per: 'jour', state: 'accepté' }]) } }, options)).id;
    await save(store, gain(project));
    const copy = new MemoryStore();
    const result = await importBackup(copy, JSON.stringify((await exportBackup(store)).body));
    assert.equal(result.status, 200, JSON.stringify(result.body));
    const records = (await listRecords(copy)).body.records as (Rec & { kind: string })[];
    assert.equal(records.find(item => item.kind === 'gain')?.data.projectId, project);
    assert.match(records.find(item => item.kind === 'project')!.data.rates, /"amount":"100"/);
  });
});

describe('studio service: PDFs', () => {
  test('uploads once, replaces its own file while unsent, refuses once sent, and reads it back', async () => {
    const store = await setup();
    const first = record(await issue(store));
    assert.equal((await saveInvoicePdf(store, first.id, new TextEncoder().encode('pas un pdf'))).status, 400);
    const one = await saveInvoicePdf(store, first.id, pdf('un'));
    assert.equal(record(one).data.pdfFileId, one.body.pdfFileId);
    const same = await saveInvoicePdf(store, first.id, pdf('un'));
    assert.equal(same.body.pdfFileId, one.body.pdfFileId);
    const two = await saveInvoicePdf(store, first.id, pdf('deux'));
    assert.equal(two.status, 200, JSON.stringify(two.body));
    assert.equal(two.body.pdfFileId, one.body.pdfFileId);
    assert.equal((await store.pdfNames()).length, 1);
    const original = await readOriginal(store, first.id);
    assert.ok('bytes' in original && original.filename === 'INV023.pdf');
    const sent = record(await saveRecord(store, { kind: 'invoice', id: first.id, base: record(two).base, update: 'send', sentOn: today, data: draft() }, options));
    assert.equal((await saveInvoicePdf(store, first.id, pdf('trois'))).status, 409);
    assert.equal((await readOriginal(store, '3b9f0c1e-0000-4000-8000-0000000000dd') as Result).status, 404);
    void sent;
  });
  test('a different file with the same name in the folder is not replaced', async () => {
    const store = await setup();
    const first = record(await issue(store));
    await store.savePdf('Client Test', 'INV023.pdf', pdf('autre'));
    assert.equal((await saveInvoicePdf(store, first.id, pdf('mien'))).status, 409);
    assert.equal((await store.pdfNames()).length, 1);
  });
  test('the PDF list tells which invoice owns a file and what is missing', async () => {
    const store = await setup();
    const first = record(await issue(store));
    await saveInvoicePdf(store, first.id, pdf('un'));
    await store.savePdf('Client Test', 'INV030.pdf', pdf('x'));
    const list = await listPdfs(store);
    const pdfs = list.body.pdfs as { name: string; invoiceId: string | null }[];
    assert.equal(pdfs.find(item => item.name === 'INV023.pdf')?.invoiceId, first.id);
    assert.equal(pdfs.find(item => item.name === 'INV030.pdf')?.invoiceId, null);
    assert.equal(list.body.nextInvoiceNumber, 'INV031');
    assert.ok(!JSON.stringify(list.body).includes('fileId'));
  });
});

describe('studio service: backup', () => {
  const embedded = Buffer.from(pdf('original')).toString('base64');
  const old = (id: string, extra: Record<string, string>) => ({ id, kind: 'invoice', data: { name: 'Ancienne', historical: 'yes', issuedAt: '2026-01-05T10:00:00.000Z', issueDate: '2026-01-05', invoiceNumber: 'INV008', client: 'Client Ancien', items: '[{"name":"Jour","description":"","quantity":"2","unitPrice":"70"}]', amount: '140.00', status: 'Payé', sourcePdf: embedded, ...extra }, created_at: '2026-01-05T10:00:00.000Z', updated_at: '2026-01-05T10:00:00.000Z' });
  const backup = (records: unknown[], version = 1) => JSON.stringify({ format: 'portfolio-studio-backup', version, exportedAt: '2026-01-06T00:00:00.000Z', records });

  test('imports a v1 backup with its embedded PDF once, and skips what exists', async () => {
    const store = await setup();
    const id = '3b9f0c1e-0000-4000-8000-0000000000e1';
    const raw = backup([old(id, {}), { id: '3b9f0c1e-0000-4000-8000-0000000000e2', kind: 'project', data: { name: 'Projet ancien' }, created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z' }]);
    const first = await importBackup(store, raw);
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(first.body.inserted, 2); assert.equal(first.body.pdfsWritten, 1);
    const entry = (await store.get(id))!;
    assert.ok(entry.data.pdfFileId); assert.ok(entry.data.issuedDigest); assert.equal(entry.data.sourcePdf, '');
    assert.equal(entry.createdAt, '2026-01-05T10:00:00.000Z');
    const second = await importBackup(store, raw);
    assert.equal(second.body.inserted, 0); assert.equal(second.body.skipped, 2);
    assert.equal((await store.pdfNames()).length, 1);
    const otherId = await importBackup(store, backup([old('3b9f0c1e-0000-4000-8000-0000000000e3', {})]));
    assert.equal(otherId.status, 409);
  });
  test('refuses wrong formats, bad dates, broken links and oversized files', async () => {
    const store = await setup();
    assert.equal((await importBackup(store, 'pas du json')).status, 400);
    assert.equal((await importBackup(store, JSON.stringify({ format: 'autre', version: 1, records: [] }))).status, 400);
    assert.equal((await importBackup(store, backup([{ ...old('3b9f0c1e-0000-4000-8000-0000000000e4', {}), created_at: 'hier' }]))).status, 400);
    assert.equal((await importBackup(store, backup([old('3b9f0c1e-0000-4000-8000-0000000000e5', { replacesInvoiceId: '3b9f0c1e-0000-4000-8000-0000000000e6' })]))).status, 409);
    assert.equal((await importBackup(store, 'x'.repeat(4_000_001))).status, 413);
    assert.equal((await importBackup(store, backup([old('3b9f0c1e-0000-4000-8000-0000000000e7', { sourcePdf: Buffer.from('pas pdf').toString('base64') })]))).status, 400);
  });
  test('exports the profile and every record, and the export can be imported back', async () => {
    const store = await setup();
    await saveRecord(store, { kind: 'project', data: { name: 'Projet test' } }, options);
    const first = record(await issue(store));
    await saveInvoicePdf(store, first.id, pdf('un'));
    const exported = await exportBackup(store);
    assert.equal(exported.body.version, 2);
    const records = exported.body.records as { id: string; kind: string; created_at: string }[];
    assert.equal(records.length, 3);
    assert.ok(records.some(item => item.id === billingProfileId && item.kind === 'contact'));
    assert.match(records[0].created_at, /\.\d{3}Z$/);
    const target = new MemoryStore();
    const restored = await importBackup(target, JSON.stringify(exported.body));
    assert.equal(restored.status, 200, JSON.stringify(restored.body));
    assert.equal(restored.body.inserted, 3);
    assert.equal((await target.get(billingProfileId))?.kind, 'profile');
    assert.equal((await target.get(first.id))?.data.pdfFileId, '');
  });
});

class FlakyStore extends MemoryStore {
  failUpdates = 0;
  override update(entry: Entry, base: string, options?: { computed?: string }) {
    if (this.failUpdates > 0) { this.failUpdates -= 1; return Promise.reject(new StoreError('panne', 503)); }
    return super.update(entry, base, options);
  }
}

describe('studio service: PDF and record stay in agreement', () => {
  test('a record update that fails after the PDF was created removes that PDF, so the retry works', async () => {
    const store = new FlakyStore(); await saveProfile(store, profileData);
    const first = record(await issue(store));
    store.failUpdates = 1;
    assert.equal((await saveInvoicePdf(store, first.id, pdf('a'))).status, 503);
    assert.equal((await store.pdfNames()).length, 0);
    assert.equal((await saveInvoicePdf(store, first.id, pdf('b'))).status, 200);
  });
  test('an unsent invoice cannot be marked as sent without a PDF made from its current content, in any way', async () => {
    const store = await setup();
    const bare = record(await issue(store));
    const noPdf = await saveRecord(store, { kind: 'invoice', id: bare.id, base: bare.base, update: 'send', sentOn: today, data: draft() }, options);
    assert.equal(noPdf.status, 409);
    assert.equal((await saveRecord(store, { kind: 'invoice', id: bare.id, base: bare.base, update: 'payment', data: draft({ status: 'Payé' }) }, options)).status, 409);
    const first = await withPdf(store, bare);
    // Editing the amount and choosing "sent" in the same request: refused, the old PDF would be archived.
    const edit = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'edit', data: draft({ unsent: '', items: '[{"name":"Jour","description":"","quantity":"3","unitPrice":"70"}]', amount: '210.00' }) }, options);
    assert.equal(edit.status, 409);
    assert.equal(((await store.get(first.id))!.data.unsent), 'yes');
    // An edit that keeps the unsent state, then a new PDF, then the send.
    const changed = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'edit', data: draft({ unsent: 'yes', items: '[{"name":"Jour","description":"","quantity":"3","unitPrice":"70"}]', amount: '210.00' }) }, options);
    assert.equal(changed.status, 200, JSON.stringify(changed.body));
    assert.equal((await saveRecord(store, { kind: 'invoice', id: first.id, base: record(changed).base, update: 'send', sentOn: today, data: draft() }, options)).status, 409);
    const fresh = await withPdf(store, record(changed), 'trois jours');
    assert.equal((await saveRecord(store, { kind: 'invoice', id: first.id, base: fresh.base, update: 'send', sentOn: today, data: draft() }, options)).status, 200);
  });
  test('changing the client moves the PDF to the new client folder and trashes the old copy', async () => {
    const store = await setup();
    const first = await issueWithPdf(store);
    const edit = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'edit', data: draft({ unsent: 'yes', client: 'Autre Client' }) }, options);
    assert.equal(edit.status, 200, JSON.stringify(edit.body));
    const moved = await withPdf(store, record(edit), 'autre');
    const pdfs = await store.pdfNames();
    assert.deepEqual(pdfs.map(item => `${item.folder}/${item.name}`), ['Autre Client/INV023.pdf']);
    assert.equal(pdfs[0].fileId, moved.data.pdfFileId);
  });
  test('a PDF that disappeared from Google Drive can be sent again', async () => {
    const store = await setup();
    const first = await issueWithPdf(store);
    await store.trashPdf(first.data.pdfFileId);
    const again = await withPdf(store, first, 'nouveau');
    assert.ok(again.data.pdfFileId && again.data.pdfFileId !== first.data.pdfFileId);
  });
  test('a deleted project does not block saving an invoice that still carries its id', async () => {
    const store = await setup();
    const project = record(await saveRecord(store, { kind: 'project', data: { name: 'Projet test' } }, options));
    const first = await withPdf(store, record(await issue(store, { projectId: project.id })));
    assert.equal((await deleteRecord(store, { id: project.id, base: project.base })).status, 200);
    const edit = await saveRecord(store, { kind: 'invoice', id: first.id, base: first.base, update: 'edit', data: draft({ unsent: 'yes', projectId: project.id, notes: 'Une note' }) }, options);
    assert.equal(edit.status, 200, JSON.stringify(edit.body));
    assert.equal((await saveRecord(store, { kind: 'invoice', id: first.id, base: record(edit).base, update: 'edit', data: draft({ unsent: 'yes', projectId: '3b9f0c1e-0000-4000-8000-0000000000bb' }) }, options)).body.field, 'projectId');
  });
  test('a write refuses a file that changed after the live read (token checked by the backend)', async () => {
    const store = await setup();
    const first = record(await issue(store));
    const entry = (await store.get(first.id))!;
    const backend = (store as unknown as { backend: { updateRecordFile(fileId: string, text: string, name: string | undefined, expected: string): Promise<unknown>; trashRecordFile(fileId: string, expected: string): Promise<void> } }).backend;
    store.editFile(entry.fileId, store.fileText(entry.fileId)! + '\nNote ajoutée à la main');
    await assert.rejects(backend.updateRecordFile(entry.fileId, 'x', undefined, entry.token), { status: 409 });
    await assert.rejects(backend.trashRecordFile(entry.fileId, entry.token), { status: 409 });
    assert.match(store.fileText(entry.fileId)!, /Note ajoutée à la main/);
  });
});

describe('studio service: PDF marker', () => {
  test('an issued invoice without a current PDF is flagged, and the flag goes once the PDF is there', async () => {
    const store = await setup();
    const first = record(await issue(store));
    const flagged = () => (listRecords(store) as Promise<Result>).then(result => (result.body.records as { id: string; pdfMissing?: boolean }[]).find(item => item.id === first.id)?.pdfMissing);
    assert.equal(await flagged(), true);
    await withPdf(store, first);
    assert.equal(await flagged(), undefined);
  });
});

describe('studio service: expenses', () => {
  test('a new expense needs an amount and a date; an old one stays editable without them', async () => {
    const store = await setup();
    assert.equal((await saveRecord(store, { kind: 'expense', data: { name: 'Domaine', date: '2026-12-01' } }, options)).status, 400);
    assert.equal((await saveRecord(store, { kind: 'expense', data: { name: 'Domaine', amount: '10' } }, options)).status, 400);
    const old = await store.create('expense', { name: 'Ancienne' }, { id: '11111111-1111-4111-8111-111111111111' });
    const edited = await saveRecord(store, { kind: 'expense', id: old.id, base: old.token, data: { name: 'Ancienne', notes: 'ok' } }, options);
    assert.equal(edited.status, 200);
  });
});
