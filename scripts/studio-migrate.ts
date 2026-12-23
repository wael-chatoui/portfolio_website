import { readFileSync, statSync } from 'node:fs';
import { kinds, clean, type Kind } from '../src/lib/studio';
import { billingProfileId } from '../src/lib/studio-profile';
import { invoicePdfFilename } from '../src/lib/studio-invoice-policy';
import { withIssuedDigest } from '../src/lib/studio-invoice-digest';
import { safeFileName, type StoreKind } from '../src/lib/studio-format';
import { ConflictError, maxPdfBytes, sha256Hex, type StudioStore } from '../src/lib/studio-store';
import { FolderStore } from '../src/lib/studio-store-folder';

// Writes a studio backup (JSON v1 or v2) into a store, idempotently: records that already exist (same id) are skipped,
// embedded PDFs are written under Factures/<client folder>/ unless the same bytes are already there.
//   tsx scripts/studio-migrate.ts <backup.json> [--out <dir>] [--sequence N]
// --sequence N sets the profile numbering (invoiceSequence N, invoiceLastNumber INVnnn). It is never assumed.
// The script prints counts only, never the content of a record.

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isoStamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const maxBackupBytes = 60_000_000;

export type MigrationReport = {
  records: number; created: number; skipped: number; pdfsWritten: number; pdfsReused: number;
  byKind: Record<string, number>;
  /** One line per failed record: id prefix and reason, never data. */
  problems: string[];
};
type Parsed = { id: string; kind: Kind; data: Record<string, unknown>; createdAt?: string };

function parseBackup(backup: unknown): Parsed[] {
  const input = backup as { format?: unknown; version?: unknown; records?: unknown } | null;
  if (!input || typeof input !== 'object' || input.format !== 'portfolio-studio-backup' || (input.version !== 1 && input.version !== 2) || !Array.isArray(input.records)) throw new Error('Format de sauvegarde non reconnu.');
  const seen = new Set<string>();
  return input.records.map((record: unknown, index: number) => {
    const item = record as { id?: unknown; kind?: unknown; data?: unknown; created_at?: unknown } | null;
    if (!item || typeof item.id !== 'string' || !uuid.test(item.id) || !kinds.includes(item.kind as Kind) || !item.data || typeof item.data !== 'object' || Array.isArray(item.data)) throw new Error(`Entrée ${index} invalide.`);
    const id = item.id.toLowerCase();
    if (seen.has(id)) throw new Error(`Identifiant en double (entrée ${index}).`);
    seen.add(id);
    return { id, kind: item.kind as Kind, data: item.data as Record<string, unknown>, createdAt: typeof item.created_at === 'string' && isoStamp.test(item.created_at) ? item.created_at : undefined };
  });
}

export async function migrateBackup(backup: unknown, store: StudioStore, options: { sequence?: number } = {}): Promise<MigrationReport> {
  const records = parseBackup(backup);
  const report: MigrationReport = { records: records.length, created: 0, skipped: 0, pdfsWritten: 0, pdfsReused: 0, byKind: {}, problems: [] };
  const existing = new Set((await store.list()).map(entry => entry.id));
  const pdfs = await store.pdfNames();
  const folders = new Map(records.filter(record => record.kind === 'contact').map(record => [record.id, typeof record.data.driveFolder === 'string' ? record.data.driveFolder.trim() : '']));
  const order = (record: Parsed) => record.id === billingProfileId ? 0 : ({ contact: 1, project: 2, expense: 3, gain: 4, invoice: 5 } as Record<Kind, number>)[record.kind];
  for (const record of [...records].sort((a, b) => order(a) - order(b))) {
    const label = record.id.slice(0, 8);
    try {
      if (existing.has(record.id)) { report.skipped += 1; continue; }
      const storeKind: StoreKind = record.id === billingProfileId && record.kind === 'contact' ? 'profile' : record.kind;
      const raw = { ...record.data } as Record<string, unknown>;
      let embedded: Buffer | null = null;
      if (record.kind === 'invoice' && typeof raw.sourcePdf === 'string' && raw.sourcePdf) {
        embedded = Buffer.from(raw.sourcePdf, 'base64');
        if (!embedded.length || embedded.length > maxPdfBytes || embedded.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error('PDF original invalide');
        if (typeof raw.sourceSha256 === 'string' && raw.sourceSha256 && raw.sourceSha256 !== sha256Hex(embedded)) throw new Error('sha256 du PDF différent de celui de la fiche');
      }
      let data = clean(record.kind, raw);
      if (!data) throw new Error('données refusées par la validation');
      if (storeKind === 'profile' && options.sequence !== undefined) {
        data = { ...data, invoiceSequence: String(options.sequence), invoiceLastNumber: options.sequence > 0 ? `INV${String(options.sequence).padStart(3, '0')}` : '' };
      }
      if (embedded) {
        const sha256 = sha256Hex(embedded);
        const known = pdfs.find(pdf => pdf.sha256 === sha256);
        let fileId: string;
        if (known) { fileId = known.fileId; report.pdfsReused += 1; } else {
          const folder = safeFileName(folders.get(data.clientId) || data.client || 'Sans client');
          const name = data.invoiceNumber ? invoicePdfFilename(data.invoiceNumber) : `${safeFileName(data.name, 'Facture')}.pdf`;
          let saved;
          try { saved = await store.savePdf(folder, name, embedded); } catch (error) {
            if (!(error instanceof ConflictError)) throw error;
            saved = await store.savePdf(folder, name.replace(/\.pdf$/, ` (${label}).pdf`), embedded);
          }
          fileId = saved.fileId; report.pdfsWritten += 1;
          pdfs.push({ fileId, name, folder, sha256 });
        }
        data = { ...data, pdfFileId: fileId, pdfSha256: sha256, sourceSha256: data.sourceSha256 || sha256 };
      }
      if (record.kind === 'invoice' && data.historical === 'yes' && data.issuedAt && data.unsent !== 'yes') data = withIssuedDigest(data);
      await store.create(storeKind, data, { id: record.id, createdAt: record.createdAt });
      existing.add(record.id);
      report.created += 1; report.byKind[storeKind] = (report.byKind[storeKind] || 0) + 1;
    } catch (error) {
      report.problems.push(`${label} : ${error instanceof Error ? error.message : 'erreur'}`);
    }
  }
  return report;
}

function main() {
  const args = process.argv.slice(2);
  const option = (name: string) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined; };
  const file = args.find((arg, index) => !arg.startsWith('--') && !(index > 0 && args[index - 1].startsWith('--')));
  const out = option('--out') || './.studio-local';
  const sequenceText = option('--sequence');
  if (!file || (sequenceText !== undefined && !/^\d{1,8}$/.test(sequenceText))) {
    console.error('Usage : tsx scripts/studio-migrate.ts <sauvegarde.json> [--out <dossier>] [--sequence N]');
    process.exit(2);
  }
  if (statSync(file).size > maxBackupBytes) { console.error('Sauvegarde trop volumineuse.'); process.exit(2); }
  const backup: unknown = JSON.parse(readFileSync(file, 'utf8'));
  migrateBackup(backup, new FolderStore(out), { sequence: sequenceText === undefined ? undefined : Number(sequenceText) }).then(report => {
    console.log(`Fiches lues : ${report.records}, créées : ${report.created}, déjà présentes : ${report.skipped}`);
    console.log(`Par type : ${Object.entries(report.byKind).map(([kind, count]) => `${kind} ${count}`).join(', ') || 'aucun'}`);
    console.log(`PDF écrits : ${report.pdfsWritten}, déjà présents : ${report.pdfsReused}`);
    if (report.problems.length) { console.error(`Échecs (${report.problems.length}) :\n${report.problems.join('\n')}`); process.exit(1); }
  }, error => { console.error(error instanceof Error ? error.message : 'Erreur'); process.exit(1); });
}
if (typeof require !== 'undefined' && require.main === module) main();
