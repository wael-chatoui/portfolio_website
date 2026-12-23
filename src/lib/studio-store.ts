import { createHash } from 'node:crypto';
import { clean, type Kind } from './studio';
import { billingProfileId } from './studio-profile';
import { invoiceNumberParts } from './studio-invoice-policy';
import { digestProblem } from './studio-invoice-digest';
import { cleanKindOf, fileNameFor, numberFromFileName, parseFile, renamedFileName, serializeFile, studioReadme, nameKey, safeFileName, type StoreKind } from './studio-format';

// Storage contract of the studio, the loading rules shared by every store, and a generic store built on a small file backend.
// Server side only. Client code may use `import type` from here and nothing else.

export type { StoreKind } from './studio-format';
export const maxPdfBytes = 5 * 1024 * 1024;
export const maxRecordBytes = 1_000_000;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Entry = {
  id: string;
  kind: StoreKind;
  /** Values validated by clean(); a file that cannot be read keeps only its name (and its invoice number). */
  data: Record<string, string>;
  /** Unknown front matter keys, rewritten verbatim. Never sent through clean(). */
  extra: Record<string, string>;
  fileId: string;
  fileName: string;
  /** Content hash: the base the UI sends back on every save. */
  token: string;
  /** When the file was created, as the store reports it (used to settle duplicates). */
  createdTime: string;
  /** `createdAt` front matter key, else the file creation time. */
  createdAt: string;
  /** Last modification time of the file. */
  updatedAt: string;
  /** Raw text of the generated "Ce que le projet m'a rapporté" section, kept as read. */
  computed?: string;
  /** Present when the entry is read only: the file is unreadable, refused by clean(), duplicated or edited after sending. */
  problem?: string;
  /** Lines or sections that were ignored on read. */
  warnings?: string[];
};

export type PdfInfo = { fileId: string; name: string; folder: string; sha256?: string };
export type PdfReplace = { fileId: string; sha256?: string };
export type CreateOptions = { id?: string; createdAt?: string; extra?: Record<string, string>; computed?: string };
export type UpdateOptions = { computed?: string };

export interface StudioStore {
  list(): Promise<Entry[]>;
  get(id: string): Promise<Entry | null>;
  create(kind: StoreKind, data: Record<string, string>, options?: CreateOptions): Promise<Entry>;
  /** Writes `entry.data` (and `entry.extra`) when the file still has the token `base`; ConflictError otherwise. */
  update(entry: Entry, base: string, options?: UpdateOptions): Promise<Entry>;
  trash(entry: Entry, base: string): Promise<void>;
  pdfNames(): Promise<PdfInfo[]>;
  /** Without `replace`, a file with the same name and other bytes in the folder gives ConflictError; the same bytes return the existing file. */
  savePdf(folder: string, name: string, bytes: Uint8Array, replace?: PdfReplace | string): Promise<{ fileId: string; sha256: string }>;
  readPdf(fileId: string): Promise<Uint8Array>;
  /** Trashes exactly this file. */
  trashPdf(fileId: string): Promise<void>;
}

export class StoreError extends Error {
  constructor(message: string, readonly status = 500) { super(message); this.name = 'StoreError'; }
}
export class ConflictError extends StoreError {
  constructor(message = 'Ce fichier a changé dans Google Drive depuis ta lecture. Recharge.') { super(message, 409); this.name = 'ConflictError'; }
}
export const readOnlyMessage = 'Cette fiche est illisible ou en lecture seule : corrige le fichier dans Google Drive (son historique permet de retrouver la version précédente).';

export const sha256Hex = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');

/** A stable UUID for a file that carries no usable id: the same file always gets the same one. */
export function derivedId(fileId: string): string {
  const hex = sha256Hex('studio-file:' + fileId);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function createMutex() {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const run = tail.then(task, task);
    tail = run.then(() => undefined, () => undefined);
    return run;
  };
}

/** Validates data for a kind and returns it cleaned, or throws a 400. */
export function cleanOrThrow(kind: StoreKind, data: Record<string, string>): Record<string, string> {
  const cleaned = clean(cleanKindOf(kind), data);
  if (!cleaned) throw new StoreError('Données invalides.', 400);
  return cleaned;
}

export function assertWritable(entry: Entry) {
  if (entry.problem) throw new StoreError(readOnlyMessage, 422);
}

/** Checks the bytes of a PDF before it is written. */
export function assertPdf(bytes: Uint8Array) {
  if (!bytes.length || bytes.length > maxPdfBytes || Buffer.from(bytes.subarray(0, 5)).toString('latin1') !== '%PDF-') throw new StoreError('Le fichier doit être un PDF de moins de 5 Mo.', 400);
}
export function assertPdfPlace(folder: string, name: string) {
  if (!folder || folder !== safeFileName(folder) || !/\.pdf$/i.test(name) || name !== safeFileName(name)) throw new StoreError('Nom de dossier ou de fichier invalide.', 400);
}

// ---------- Loading ----------

export type RawFile = {
  fileId: string;
  name: string;
  /** Kind given by the folder the file lives in (`profile` for Profil.md). */
  kind: StoreKind;
  text: string | null;
  token: string;
  createdTime: string;
  modifiedTime: string;
  /** Set by the store when it could not read the file (too large, shortcut, not text…). */
  problem?: string;
};

const flat = (value: string, max: number) => value.replace(/[\r\n\u000b\u000c\u0085\u2028\u2029]+/g, ' ').trim().slice(0, max);
function rawValue(text: string, key: string): string {
  const match = text.match(new RegExp(`^${key}[ \\t]*:[ \\t]*(.*)$`, 'm'));
  if (!match) return '';
  const value = match[1].trim();
  if (value.startsWith('"')) { try { const parsed: unknown = JSON.parse(value); if (typeof parsed === 'string') return flat(parsed, 120); } catch { /* keep the raw text */ } }
  return flat(value, 120);
}
const fileLabel = (name: string) => name.replace(/\.md$/i, '');

/** The little that is known of a file that cannot be loaded: enough to list it and to count its number. */
function problemEntry(file: RawFile, problem: string, warnings: string[] = [], id = ''): Entry {
  const text = file.text || '';
  const data: Record<string, string> = { name: flat(rawValue(text, 'name') || fileLabel(file.name), 120) || 'Fichier illisible' };
  if (file.kind === 'invoice') {
    const candidates = [numberFromFileName(file.name), rawValue(text, 'invoiceNumber'), text.match(/\bINV-?\d{3,8}\b/i)?.[0] || ''];
    const number = candidates.find(value => value && invoiceNumberParts(value));
    if (number) data.invoiceNumber = number;
  }
  return { id: id || derivedId(file.fileId), kind: file.kind, data, extra: {}, fileId: file.fileId, fileName: file.name, token: file.token, createdTime: file.createdTime, createdAt: file.createdTime, updatedAt: file.modifiedTime, problem, ...(warnings.length ? { warnings } : {}) };
}

/** Fields that, once removed, make the data valid again: a hint for the banner, not a proof. */
function suspectFields(kind: Kind, data: Record<string, string>): string[] {
  return Object.keys(data).filter(key => {
    if (!data[key]) return false;
    const { [key]: removed, ...rest } = data;
    void removed;
    return !!clean(kind, { name: 'x', ...rest });
  });
}

function loadOne(file: RawFile): Entry {
  if (file.problem) return problemEntry(file, file.problem);
  if (file.text === null) return problemEntry(file, 'Le fichier n’a pas pu être lu.');
  if (Buffer.byteLength(file.text, 'utf8') > maxRecordBytes) return problemEntry(file, 'Le fichier est trop volumineux.');
  const parsed = parseFile(file.kind, file.text);
  if (!parsed.ok) return problemEntry(file, parsed.problem, parsed.warnings);
  const warnings = [...parsed.warnings];
  let id = parsed.id.toLowerCase();
  let problem: string | undefined;
  if (file.kind === 'profile') {
    if (id && id !== billingProfileId) warnings.push('Identifiant du profil ignoré : il est fixe.');
    id = billingProfileId;
  } else if (!id) id = derivedId(file.fileId);
  else if (!uuidPattern.test(id)) { id = derivedId(file.fileId); problem = 'Identifiant invalide dans l’en-tête du fichier.'; }
  const data = clean(cleanKindOf(file.kind), parsed.data);
  if (!data) {
    const suspects = suspectFields(cleanKindOf(file.kind), parsed.data);
    const hint = suspects.length ? ` (champ : ${suspects.slice(0, 3).join(', ')})` : '';
    return problemEntry(file, `Une valeur du fichier est refusée${hint}.`, warnings, id);
  }
  if (file.kind === 'invoice' && !problem) problem = digestProblem(data) || undefined;
  const entry: Entry = {
    id, kind: file.kind, data, extra: parsed.extra, fileId: file.fileId, fileName: file.name, token: file.token,
    createdTime: file.createdTime, createdAt: parsed.createdAt || file.createdTime, updatedAt: file.modifiedTime,
  };
  if (parsed.computed) entry.computed = parsed.computed;
  if (problem) entry.problem = problem;
  if (warnings.length) entry.warnings = warnings;
  return entry;
}

const byAge = (a: Entry, b: Entry) => (a.kind === 'profile' ? 0 : 1) - (b.kind === 'profile' ? 0 : 1) || a.createdTime.localeCompare(b.createdTime) || a.fileId.localeCompare(b.fileId);

/**
 * Turns the files of every folder into entries. Nothing is written.
 * - unreadable or refused files stay in the list, read only, with a `problem`;
 * - two files with the same id: the oldest wins, the other one becomes a read only copy with its own derived id;
 * - a file without id gets a derived one.
 */
export function loadEntries(files: RawFile[]): Entry[] {
  const entries = files.map(loadOne);
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    if (entry.problem && entry.id === derivedId(entry.fileId)) continue;
    groups.set(entry.id, [...(groups.get(entry.id) || []), entry]);
  }
  for (const [id, group] of groups) {
    const ordered = [...group].sort(byAge);
    const reserved = id === billingProfileId;
    ordered.forEach((entry, index) => {
      if (index === 0 && (!reserved || entry.kind === 'profile')) return;
      entry.problem = reserved && entry.kind !== 'profile' ? 'Cet identifiant est réservé au profil de facturation.' : `Identifiant en double : ce fichier est une copie de « ${fileLabel(ordered[0].fileName)} ».`;
      entry.id = derivedId(entry.fileId);
    });
  }
  return entries.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

export const findEntry = (entries: Entry[], id: string) => entries.find(entry => entry.id === id) || null;

/** The file text for an entry; the generated project block is kept as read unless a new one is given. */
export function entryText(entry: Pick<Entry, 'id' | 'kind' | 'data' | 'extra' | 'createdAt' | 'computed'>, computed?: string): string {
  return serializeFile(entry.kind, { id: entry.id, createdAt: entry.createdAt, data: entry.data, extra: entry.extra, computed: computed ?? entry.computed });
}

export type PdfPlan = { action: 'create' } | { action: 'reuse' | 'overwrite'; fileId: string };
/**
 * What to do with a PDF write, shared by every backend (A3): never replace by name.
 * `sameName` is the file already at this folder and name, `target` the file named by `replace`.
 */
export function planPdfWrite(sha256: string, sameName: PdfInfo | undefined, replace: PdfReplace | undefined, target: PdfInfo | undefined): PdfPlan {
  if (replace) {
    if (!target) throw new ConflictError('Le PDF à remplacer n’existe plus dans Google Drive. Recharge.');
    if (replace.sha256 && target.sha256 !== replace.sha256) throw new ConflictError('Le PDF a changé dans Google Drive depuis ta lecture. Recharge.');
    return { action: 'overwrite', fileId: target.fileId };
  }
  if (!sameName) return { action: 'create' };
  if (sameName.sha256 === sha256) return { action: 'reuse', fileId: sameName.fileId };
  throw new ConflictError('Un autre fichier porte déjà ce nom dans ce dossier.');
}

// ---------- Generic store on a file backend ----------

export interface FileBackend {
  /** Every record file of the four folders and Profil.md, with its text. */
  listRecordFiles(): Promise<RawFile[]>;
  /** Live read of one file; null when it is gone or trashed. */
  readRecordFile(fileId: string): Promise<RawFile | null>;
  createRecordFile(kind: StoreKind, name: string, text: string): Promise<RawFile>;
  /** `expected` is the token the caller read: the backend compares it with the file right before it writes (ConflictError on a mismatch). */
  updateRecordFile(fileId: string, text: string, newName: string | undefined, expected: string): Promise<RawFile>;
  trashRecordFile(fileId: string, expected: string): Promise<void>;
  /** Writes LISEZ-MOI.md when it is missing or describes an older format. */
  ensureReadme(text: string): Promise<void>;
  listPdfs(): Promise<PdfInfo[]>;
  /** Backend rules: with `replace`, the file must exist and have the sha256 given (else ConflictError); without it, an existing name with other bytes is a ConflictError. */
  writePdf(folder: string, name: string, bytes: Uint8Array, replace?: PdfReplace): Promise<{ fileId: string; sha256: string }>;
  readPdf(fileId: string): Promise<Uint8Array>;
  trashPdf(fileId: string): Promise<void>;
}

export class FileBackedStore implements StudioStore {
  private readonly exclusive = createMutex();
  constructor(protected readonly backend: FileBackend) {}

  async list(): Promise<Entry[]> { return loadEntries(await this.backend.listRecordFiles()); }
  async get(id: string): Promise<Entry | null> { return findEntry(await this.list(), id.toLowerCase()); }

  create(kind: StoreKind, data: Record<string, string>, options: CreateOptions = {}): Promise<Entry> {
    return this.exclusive(async () => {
      const cleaned = cleanOrThrow(kind, data);
      const id = (options.id || (kind === 'profile' ? billingProfileId : crypto.randomUUID())).toLowerCase();
      if (!uuidPattern.test(id) || (kind === 'profile') !== (id === billingProfileId)) throw new StoreError('Identifiant invalide.', 400);
      const files = await this.backend.listRecordFiles();
      const entries = loadEntries(files);
      if (entries.some(entry => entry.id === id) || (kind === 'profile' && files.some(file => file.kind === 'profile'))) throw new StoreError('Cet identifiant existe déjà.', 409);
      const taken = new Set(files.filter(file => file.kind === kind).map(file => nameKey(file.name)));
      const createdAt = options.createdAt || new Date().toISOString();
      const entry = { id, kind, data: cleaned, extra: options.extra || {}, createdAt, computed: options.computed };
      const created = await this.backend.createRecordFile(kind, fileNameFor(kind, cleaned, id, taken), entryText(entry));
      await this.backend.ensureReadme(studioReadme());
      return loadEntries([created])[0];
    });
  }

  update(entry: Entry, base: string, options: UpdateOptions = {}): Promise<Entry> {
    return this.exclusive(async () => {
      assertWritable(entry);
      const data = cleanOrThrow(entry.kind, entry.data);
      // The slow listing comes first, so that the live read, the comparison and the write are adjacent.
      const files = await this.backend.listRecordFiles();
      const live = await this.backend.readRecordFile(entry.fileId);
      if (!live) throw new ConflictError('Ce fichier a été supprimé ou déplacé dans Google Drive. Recharge.');
      if (live.token !== base) throw new ConflictError();
      const current = loadEntries([live])[0];
      if (current.kind !== entry.kind) throw new ConflictError();
      if (current.problem) throw new StoreError(readOnlyMessage, 422);
      const taken = new Set(files.filter(file => file.kind === entry.kind && file.fileId !== entry.fileId).map(file => nameKey(file.name)));
      const name = renamedFileName(live.name, entry.kind, data, entry.id, taken);
      const written = await this.backend.updateRecordFile(entry.fileId, entryText({ ...entry, id: current.id, data, createdAt: current.createdAt }, options.computed ?? current.computed), name === live.name ? undefined : name, base);
      return loadEntries([written])[0];
    });
  }

  trash(entry: Entry, base: string): Promise<void> {
    return this.exclusive(async () => {
      assertWritable(entry);
      const live = await this.backend.readRecordFile(entry.fileId);
      if (!live) throw new ConflictError('Ce fichier a été supprimé ou déplacé dans Google Drive. Recharge.');
      if (live.token !== base) throw new ConflictError();
      await this.backend.trashRecordFile(entry.fileId, base);
    });
  }

  pdfNames(): Promise<PdfInfo[]> { return this.backend.listPdfs(); }

  savePdf(folder: string, name: string, bytes: Uint8Array, replace?: PdfReplace | string) {
    return this.exclusive(async () => {
      assertPdfPlace(folder, name);
      assertPdf(bytes);
      return this.backend.writePdf(folder, name, bytes, typeof replace === 'string' ? { fileId: replace } : replace);
    });
  }

  readPdf(fileId: string) { return this.backend.readPdf(fileId); }
  trashPdf(fileId: string) { return this.exclusive(() => this.backend.trashPdf(fileId)); }
}

export type { Kind };
