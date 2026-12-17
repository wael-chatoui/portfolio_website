import { ConflictError, FileBackedStore, StoreError, planPdfWrite, sha256Hex, type FileBackend, type PdfInfo, type PdfReplace, type RawFile } from './studio-store';
import { kindFolders, nameKey, type StoreKind } from './studio-format';

// In-memory store for tests. Same rules as the folder store (it shares FileBackedStore); refused in production.

type MemoryFile = { kind: StoreKind; name: string; text: string; createdTime: string; modifiedTime: string };
type MemoryPdf = { folder: string; name: string; bytes: Uint8Array; sha256: string };

class MemoryBackend implements FileBackend {
  readonly files = new Map<string, MemoryFile>();
  readonly pdfs = new Map<string, MemoryPdf>();
  readonly trashed: { fileId: string; name: string }[] = [];
  readme = '';
  private counter = 0;
  constructor(readonly now: () => string) {}
  nextId(prefix: string) { this.counter += 1; return `${prefix}${this.counter}`; }
  private raw(fileId: string, file: MemoryFile): RawFile {
    return { fileId, name: file.name, kind: file.kind, text: file.text, token: sha256Hex(file.text), createdTime: file.createdTime, modifiedTime: file.modifiedTime };
  }
  async listRecordFiles() { return [...this.files].map(([fileId, file]) => this.raw(fileId, file)); }
  async readRecordFile(fileId: string) { const file = this.files.get(fileId); return file ? this.raw(fileId, file) : null; }
  async createRecordFile(kind: StoreKind, name: string, text: string) {
    if ([...this.files.values()].some(file => file.kind === kind && nameKey(file.name) === nameKey(name))) throw new StoreError('Un fichier porte déjà ce nom.', 409);
    const fileId = this.nextId('f'); const time = this.now();
    const file = { kind, name, text, createdTime: time, modifiedTime: time };
    this.files.set(fileId, file);
    return this.raw(fileId, file);
  }
  async updateRecordFile(fileId: string, text: string, newName: string | undefined, expected: string) {
    const file = this.files.get(fileId);
    if (!file || sha256Hex(file.text) !== expected) throw new ConflictError();
    file.text = text; file.modifiedTime = this.now();
    if (newName && ![...this.files.values()].some(other => other !== file && other.kind === file.kind && nameKey(other.name) === nameKey(newName))) file.name = newName;
    return this.raw(fileId, file);
  }
  async trashRecordFile(fileId: string, expected: string) {
    const file = this.files.get(fileId);
    if (!file || sha256Hex(file.text) !== expected) throw new ConflictError();
    this.files.delete(fileId); this.trashed.push({ fileId, name: file.name });
  }
  async ensureReadme(text: string) { this.readme ||= text; }
  async listPdfs(): Promise<PdfInfo[]> { return [...this.pdfs].map(([fileId, pdf]) => ({ fileId, name: pdf.name, folder: pdf.folder, sha256: pdf.sha256 })); }
  async writePdf(folder: string, name: string, bytes: Uint8Array, replace?: PdfReplace) {
    const sha256 = sha256Hex(bytes); const infos = await this.listPdfs();
    const plan = planPdfWrite(sha256, infos.find(info => nameKey(info.folder) === nameKey(folder) && nameKey(info.name) === nameKey(name)), replace, replace ? infos.find(info => info.fileId === replace.fileId) : undefined);
    if (plan.action === 'reuse') return { fileId: plan.fileId, sha256 };
    if (plan.action === 'overwrite') { const pdf = this.pdfs.get(plan.fileId)!; pdf.bytes = new Uint8Array(bytes); pdf.sha256 = sha256; return { fileId: plan.fileId, sha256 }; }
    const fileId = this.nextId('p');
    this.pdfs.set(fileId, { folder, name, bytes: new Uint8Array(bytes), sha256 });
    return { fileId, sha256 };
  }
  async readPdf(fileId: string) {
    const pdf = this.pdfs.get(fileId);
    if (!pdf) throw new StoreError('PDF introuvable.', 404);
    return new Uint8Array(pdf.bytes);
  }
  async trashPdf(fileId: string) {
    const pdf = this.pdfs.get(fileId);
    if (!pdf) throw new StoreError('PDF introuvable.', 404);
    this.pdfs.delete(fileId); this.trashed.push({ fileId, name: pdf.name });
  }
}

export class MemoryStore extends FileBackedStore {
  private readonly memory: MemoryBackend;
  constructor(now: () => string = () => new Date().toISOString()) {
    if (process.env.NODE_ENV === 'production') throw new Error('Le stockage en mémoire est réservé aux tests.');
    const backend = new MemoryBackend(now);
    super(backend);
    this.memory = backend;
  }
  /** Test hook: adds a file as if it had been written or hand edited in Drive. Returns its file id. */
  putFile(kind: StoreKind, name: string, text: string, createdTime?: string): string {
    const fileId = this.memory.nextId('f'); const time = createdTime || this.memory.now();
    this.memory.files.set(fileId, { kind, name, text, createdTime: time, modifiedTime: time });
    return fileId;
  }
  /** Test hook: replaces the text of a file as a hand edit would. */
  editFile(fileId: string, text: string) {
    const file = this.memory.files.get(fileId);
    if (!file) throw new Error('unknown file');
    file.text = text; file.modifiedTime = this.memory.now();
  }
  fileText(fileId: string): string | undefined { return this.memory.files.get(fileId)?.text; }
  get trashed() { return this.memory.trashed; }
  get readme() { return this.memory.readme; }
  folderOf(kind: StoreKind) { return kind === 'profile' ? '' : kindFolders[kind]; }
}
