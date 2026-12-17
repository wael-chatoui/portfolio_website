import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { billingProfileId } from '../src/lib/studio-profile';
import { clean } from '../src/lib/studio';
import { sha256Hex } from '../src/lib/studio-store';
import { FolderStore } from '../src/lib/studio-store-folder';
import { MemoryStore } from '../src/lib/studio-store-memory';
import { digestProblem } from '../src/lib/studio-invoice-digest';
import { migrateBackup } from '../scripts/studio-migrate';

// Fictional backup: a profile, a contact with a folder, a project with multi-line notes, an expense, and three invoices
// among which two share the number INV007 (flagged numberConflict) with their embedded PDFs.
const pdfBytes = (text: string) => Buffer.from(`%PDF-1.4\n${text}\n%%EOF`);
const pdf = { a: pdfBytes('premier'), b: pdfBytes('second'), c: pdfBytes('troisième') };
const invoice = (id: string, number: string, bytes: Buffer, extra: Record<string, string> = {}) => ({
  id, kind: 'invoice', created_at: '2026-11-01T08:00:00.000Z', updated_at: '2026-11-02T08:00:00.000Z',
  data: { name: `Mission ${number}`, invoiceNumber: number, issueDate: '2026-10-01', issuedAt: '2026-10-01T09:00:00.000Z', dueDate: '2026-10-31', historical: 'yes', declared: 'yes', client: extra.client || 'Atelier Exemple', clientId: extra.clientId || '', items: '[{"name":"Jour","description":"","quantity":"1","unitPrice":"100"}]', amount: '100.00', status: 'Payé', sourceName: `${number}.pdf`, sourceSha256: sha256Hex(bytes), sourcePdf: bytes.toString('base64'), ...extra },
});
const backup = (version = 1) => ({
  format: 'portfolio-studio-backup', version, exportedAt: '2026-11-02T19:30:41.000Z',
  records: [
    { id: billingProfileId, kind: 'contact', created_at: '2026-10-01T08:00:00.000Z', updated_at: '2026-10-01T08:00:00.000Z', data: { name: 'Vendeur Fictif', role: 'billing-profile', invoiceSequence: '13', invoiceLastNumber: 'INV013', iban: 'FR0000000000000000000000000' } },
    { id: '1d7a4ea6-2222-4222-8222-222222222222', kind: 'contact', created_at: '2026-10-02T08:00:00.000Z', updated_at: '2026-10-02T08:00:00.000Z', data: { name: 'Atelier Exemple', company: 'Atelier Exemple', driveFolder: 'Atelier', notes: 'Ligne 1\n## Ligne 2\n---' } },
    { id: '1a2b3c4d-1111-4111-8111-111111111111', kind: 'project', created_at: '2026-10-03T08:00:00.000Z', updated_at: '2026-10-03T08:00:00.000Z', data: { name: 'Projet / Test', notes: 'Des notes\n\n"entre guillemets" | et pipes\n## faux titre', url: 'https://exemple.test' } },
    { id: 'ab12cd34-3333-4333-8333-333333333333', kind: 'expense', created_at: '2026-10-04T08:00:00.000Z', updated_at: '2026-10-04T08:00:00.000Z', data: { name: 'Nom de domaine', amount: '10.00', date: '2026-10-04' } },
    invoice('cd28f053-0000-4000-8000-000000000001', 'INV007', pdf.a, { client: 'Atelier Exemple', clientId: '1d7a4ea6-2222-4222-8222-222222222222', numberConflict: 'yes' }),
    invoice('9d9db6d6-0000-4000-8000-000000000002', 'INV007', pdf.b, { client: 'Autre Société', numberConflict: 'yes', sourceName: 'INV008.pdf' }),
    invoice('1db5d8d5-0000-4000-8000-000000000003', 'INV-0012', pdf.c, { client: 'Autre Société' }),
  ].map(record => version === 2 ? { ...record, data: Object.fromEntries(Object.entries(record.data).filter(([key]) => key !== 'sourcePdf')) } : record),
});

test('the two INV007 become two files, PDFs keep their sha256, sequence comes from --sequence', async () => {
  const store = new MemoryStore();
  const report = await migrateBackup(backup(), store, { sequence: 22 });
  assert.deepEqual(report.problems, []);
  assert.equal(report.created, 7);
  assert.equal(report.pdfsWritten, 3);
  const entries = await store.list();
  assert.equal(entries.length, 7);
  assert.ok(entries.every(entry => !entry.problem && !entry.warnings));
  const profile = entries.find(entry => entry.kind === 'profile')!;
  assert.equal(profile.id, billingProfileId);
  assert.equal(profile.data.invoiceSequence, '22');
  assert.equal(profile.data.invoiceLastNumber, 'INV022');
  const seven = entries.filter(entry => entry.data.invoiceNumber === 'INV007');
  assert.equal(seven.length, 2);
  assert.notEqual(seven[0].fileName, seven[1].fileName);
  assert.ok(seven.every(entry => entry.data.numberConflict === 'yes'));
  for (const entry of entries.filter(item => item.kind === 'invoice')) {
    const bytes = await store.readPdf(entry.data.pdfFileId);
    assert.equal(sha256Hex(bytes), entry.data.pdfSha256);
    assert.equal(entry.data.pdfSha256, entry.data.sourceSha256);
    assert.equal(entry.data.sourcePdf, '');
    assert.match(entry.data.issuedDigest, /^[0-9a-f]{64}$/);
    assert.equal(digestProblem(entry.data), null);
    assert.equal(entry.createdAt, '2026-11-01T08:00:00.000Z');
  }
  const names = (await store.pdfNames()).map(item => `${item.folder}/${item.name}`).sort();
  assert.deepEqual(names, ['Atelier/INV007.pdf', 'Autre Société/INV007.pdf', 'Autre Société/INV012.pdf']);
});

test('without --sequence the profile keeps the numbering of the backup', async () => {
  const store = new MemoryStore();
  await migrateBackup(backup(), store);
  assert.equal((await store.get(billingProfileId))?.data.invoiceSequence, '13');
});

test('a second import is a no-op', async () => {
  const store = new MemoryStore();
  await migrateBackup(backup(), store, { sequence: 22 });
  const before = (await store.list()).map(entry => entry.token).sort();
  const again = await migrateBackup(backup(), store, { sequence: 22 });
  assert.equal(again.created, 0);
  assert.equal(again.skipped, 7);
  assert.equal(again.pdfsWritten, 0);
  assert.deepEqual((await store.list()).map(entry => entry.token).sort(), before);
  assert.equal((await store.pdfNames()).length, 3);
});

test('a PDF already present with the same bytes is reused, a damaged PDF fails only its record', async () => {
  const store = new MemoryStore();
  const existing = await store.savePdf('Ailleurs', 'INV007.pdf', pdf.a);
  const data = backup();
  (data.records[6].data as Record<string, string>).sourceSha256 = '0'.repeat(64);
  const report = await migrateBackup(data, store, { sequence: 22 });
  assert.equal(report.pdfsReused, 1);
  assert.equal(report.problems.length, 1);
  assert.match(report.problems[0], /^1db5d8d5 : sha256/);
  assert.equal(report.created, 6);
  assert.equal((await store.list()).find(entry => entry.data.pdfFileId === existing.fileId)?.data.invoiceNumber, 'INV007');
});

test('v2 backups without embedded PDFs migrate too, and bad backups are refused', async () => {
  const store = new MemoryStore();
  const report = await migrateBackup(backup(2), store, { sequence: 22 });
  assert.equal(report.created, 7);
  assert.equal(report.pdfsWritten, 0);
  await assert.rejects(migrateBackup({ format: 'autre', version: 1, records: [] }, store), /Format/);
  await assert.rejects(migrateBackup({ format: 'portfolio-studio-backup', version: 3, records: [] }, store), /Format/);
  await assert.rejects(migrateBackup({ format: 'portfolio-studio-backup', version: 1, records: [{ id: 'x', kind: 'project', data: {} }] }, store), /invalide/);
  const duplicated = backup(); duplicated.records.push(duplicated.records[2]);
  await assert.rejects(migrateBackup(duplicated, store), /double/);
});

test('every record survives a round trip through files on disk', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'studio-migrate-'));
  try {
    const source = backup();
    const store = new FolderStore(dir);
    const report = await migrateBackup(source, store, { sequence: 22 });
    assert.deepEqual(report.problems, []);
    const entries = await new FolderStore(dir).list();
    assert.equal(entries.length, source.records.length);
    for (const record of source.records) {
      const entry = entries.find(item => item.id === record.id)!;
      assert.ok(entry, record.id);
      const kind = record.id === billingProfileId ? 'contact' : (record.kind as 'project' | 'contact' | 'invoice' | 'expense');
      const expected = clean(kind, record.data)!;
      delete (expected as Record<string, string>).sourcePdf;
      for (const key of ['pdfFileId', 'pdfSha256', 'issuedDigest', 'invoiceSequence', 'invoiceLastNumber']) { delete expected[key]; }
      const got = { ...entry.data }; for (const key of ['pdfFileId', 'pdfSha256', 'issuedDigest', 'invoiceSequence', 'invoiceLastNumber', 'sourcePdf']) delete got[key];
      for (const key of Object.keys(expected)) assert.equal(got[key], expected[key], `${record.id.slice(0, 8)} ${key}`);
    }
    assert.deepEqual((await readdir(path.join(dir, 'Studio', 'Projets'))), ['Projet - Test.md']);
    assert.equal((await readdir(path.join(dir, 'Factures'))).length, 2);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
