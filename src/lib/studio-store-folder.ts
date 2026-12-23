import { mkdir, readdir, readFile, rename, stat, lstat, unlink, writeFile, realpath } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { ConflictError, FileBackedStore, StoreError, maxPdfBytes, maxRecordBytes, planPdfWrite, sha256Hex, type FileBackend, type PdfInfo, type PdfReplace, type RawFile } from './studio-store';
import { invoicesFolderName, kindFolders, nameKey, profileFileName, readmeFileName, studioFolderName, type StoreKind } from './studio-format';
import { kinds } from './studio';

// Local store: the same layout as Drive on a disk folder (STUDIO_LOCAL_DIR). Token = sha256 of the content.
//   <dir>/Studio/Projets|Contacts|Dépenses|Suivi des factures|Gains/*.md, <dir>/Studio/Profil.md, <dir>/Factures/<client>/*.pdf
// A file id is its path relative to <dir>. Deleted files move to <dir>/.trash. Never used in production.

const trashFolder = '.trash';
const decoder = new TextDecoder('utf-8', { fatal: true });
const isoTime = (date: Date, fallback: Date) => (Number.isFinite(date.getTime()) && date.getTime() > 0 ? date : fallback).toISOString();
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT';

class FolderBackend implements FileBackend {
  private readonly shaCache = new Map<string, { size: number; mtimeMs: number; sha256: string }>();
  constructor(readonly root: string) {}

  /** Resolves a file id to a path inside the store, or refuses it. */
  private locate(fileId: string, top: string, extension: string): string {
    const parts = fileId.split('/');
    if (!fileId || fileId.includes('\\') || fileId.includes('\0') || path.isAbsolute(fileId) || parts[0] !== top || parts.some(part => !part || part === '.' || part === '..') || !fileId.toLowerCase().endsWith(extension)) throw new StoreError('Fichier hors du dossier du studio.', 403);
    return path.join(this.root, ...parts);
  }
  /** Refuses links: a link could lead out of the studio folder. */
  private async regular(file: string) {
    let info;
    try { info = await lstat(file); } catch (error) { if (missing(error)) return null; throw error; }
    if (info.isSymbolicLink() || !info.isFile()) throw new StoreError('Fichier non autorisé.', 403);
    const parent = await realpath(path.dirname(file));
    if (!(parent + path.sep).startsWith((await realpath(this.root)) + path.sep)) throw new StoreError('Fichier hors du dossier du studio.', 403);
    return info;
  }
  private relative(file: string) { return path.relative(this.root, file).split(path.sep).join('/'); }

  private async rawFile(file: string, kind: StoreKind): Promise<RawFile | null> {
    const info = await this.regular(file);
    if (!info) return null;
    const base = { fileId: this.relative(file), name: path.basename(file), kind, createdTime: isoTime(info.birthtime, info.ctime), modifiedTime: isoTime(info.mtime, info.ctime) };
    if (info.size > maxRecordBytes) return { ...base, text: null, token: sha256Hex(`size:${info.size}:${info.mtimeMs}`), problem: 'Le fichier est trop volumineux.' };
    const bytes = await readFile(file);
    try { return { ...base, text: decoder.decode(bytes), token: sha256Hex(bytes) }; } catch { return { ...base, text: null, token: sha256Hex(bytes), problem: 'Le fichier n’est pas un texte lisible (UTF-8).' }; }
  }

  async listRecordFiles(): Promise<RawFile[]> {
    const result: RawFile[] = [];
    const studio = path.join(this.root, studioFolderName);
    for (const kind of kinds) {
      let names: string[] = [];
      try { names = await readdir(path.join(studio, kindFolders[kind])); } catch (error) { if (!missing(error)) throw error; }
      for (const name of names.sort()) {
        if (!name.toLowerCase().endsWith('.md') || name.startsWith('.')) continue;
        try { const raw = await this.rawFile(path.join(studio, kindFolders[kind], name), kind); if (raw) result.push(raw); } catch (error) { if (!(error instanceof StoreError)) throw error; }
      }
    }
    try { const profile = await this.rawFile(path.join(studio, profileFileName), 'profile'); if (profile) result.push(profile); } catch (error) { if (!(error instanceof StoreError)) throw error; }
    return result;
  }

  async readRecordFile(fileId: string) {
    const file = this.locate(fileId, studioFolderName, '.md');
    const parts = fileId.split('/');
    const kind: StoreKind | undefined = parts.length === 2 && parts[1] === profileFileName ? 'profile' : kinds.find(item => parts.length === 3 && kindFolders[item] === parts[1]);
    if (!kind) throw new StoreError('Fichier hors du dossier du studio.', 403);
    return this.rawFile(file, kind);
  }

  async createRecordFile(kind: StoreKind, name: string, text: string) {
    const folder = path.join(this.root, studioFolderName, ...(kind === 'profile' ? [] : [kindFolders[kind]]));
    await mkdir(folder, { recursive: true });
    const file = path.join(folder, name);
    try { await writeFile(file, text, { flag: 'wx' }); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new StoreError('Un fichier porte déjà ce nom.', 409); throw error; }
    return (await this.rawFile(file, kind))!;
  }

  async updateRecordFile(fileId: string, text: string, newName: string | undefined, expected: string) {
    const file = this.locate(fileId, studioFolderName, '.md');
    const current = await this.readRecordFile(fileId);
    if (!current || current.token !== expected) throw new ConflictError();
    const temporary = `${file}.${randomBytes(4).toString('hex')}.tmp`;
    await writeFile(temporary, text, { flag: 'wx' });
    let target = file;
    if (newName) {
      const renamed = path.join(path.dirname(file), newName);
      if (!(await this.regular(renamed).catch(() => ({})))) target = renamed;
    }
    await rename(temporary, target);
    if (target !== file) await unlink(file).catch(() => undefined);
    return (await this.rawFile(target, current.kind))!;
  }

  private async trashTarget(name: string) {
    const folder = path.join(this.root, trashFolder);
    await mkdir(folder, { recursive: true });
    return path.join(folder, `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomBytes(3).toString('hex')}-${name}`);
  }
  async trashRecordFile(fileId: string, expected: string) {
    const file = this.locate(fileId, studioFolderName, '.md');
    const current = await this.readRecordFile(fileId);
    if (!current || current.token !== expected) throw new ConflictError();
    await rename(file, await this.trashTarget(path.basename(file)));
  }

  async ensureReadme(text: string) {
    const file = path.join(this.root, studioFolderName, readmeFileName);
    const current = await this.regular(file) ? await readFile(file, 'utf8') : null;
    if (current !== text) await writeFile(file, text);
  }

  async listPdfs(): Promise<PdfInfo[]> {
    const base = path.join(this.root, invoicesFolderName);
    const result: PdfInfo[] = [];
    let entries;
    try { entries = await readdir(base, { withFileTypes: true }); } catch (error) { if (missing(error)) return []; throw error; }
    const scan = async (folder: string, label: string) => {
      for (const entry of await readdir(folder, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.pdf')) continue;
        const file = path.join(folder, entry.name);
        const info = await stat(file);
        const cached = this.shaCache.get(file);
        let sha256 = cached && cached.size === info.size && cached.mtimeMs === info.mtimeMs ? cached.sha256 : undefined;
        if (!sha256 && info.size <= maxPdfBytes) { sha256 = sha256Hex(await readFile(file)); this.shaCache.set(file, { size: info.size, mtimeMs: info.mtimeMs, sha256 }); }
        result.push({ fileId: this.relative(file), name: entry.name, folder: label, ...(sha256 ? { sha256 } : {}) });
      }
    };
    await scan(base, '');
    for (const entry of entries) if (entry.isDirectory() && !entry.name.startsWith('.')) await scan(path.join(base, entry.name), entry.name);
    return result;
  }

  async writePdf(folder: string, name: string, bytes: Uint8Array, replace?: PdfReplace) {
    const sha256 = sha256Hex(bytes); const infos = await this.listPdfs();
    const plan = planPdfWrite(sha256, infos.find(info => nameKey(info.folder) === nameKey(folder) && nameKey(info.name) === nameKey(name)), replace, replace ? infos.find(info => info.fileId === replace.fileId) : undefined);
    if (plan.action === 'reuse') return { fileId: plan.fileId, sha256 };
    if (plan.action === 'overwrite') {
      const file = this.locate(plan.fileId, invoicesFolderName, '.pdf');
      if (!await this.regular(file)) throw new ConflictError('Le PDF à remplacer n’existe plus dans Google Drive. Recharge.');
      const temporary = `${file}.${randomBytes(4).toString('hex')}.tmp`;
      await writeFile(temporary, bytes, { flag: 'wx' });
      await rename(temporary, file);
      return { fileId: plan.fileId, sha256 };
    }
    const directory = path.join(this.root, invoicesFolderName, folder);
    await mkdir(directory, { recursive: true });
    const file = path.join(directory, name);
    try { await writeFile(file, bytes, { flag: 'wx' }); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new ConflictError('Un autre fichier porte déjà ce nom dans ce dossier.'); throw error; }
    return { fileId: this.relative(file), sha256 };
  }

  async readPdf(fileId: string) {
    const file = this.locate(fileId, invoicesFolderName, '.pdf');
    const info = await this.regular(file);
    if (!info) throw new StoreError('PDF introuvable.', 404);
    if (info.size > maxPdfBytes) throw new StoreError('PDF trop volumineux.', 413);
    const bytes = await readFile(file);
    if (Buffer.from(bytes.subarray(0, 5)).toString('latin1') !== '%PDF-') throw new StoreError('Ce fichier n’est pas un PDF.', 422);
    return new Uint8Array(bytes);
  }

  async trashPdf(fileId: string) {
    const file = this.locate(fileId, invoicesFolderName, '.pdf');
    if (!await this.regular(file)) throw new StoreError('PDF introuvable.', 404);
    await rename(file, await this.trashTarget(path.basename(file)));
  }
}

export class FolderStore extends FileBackedStore {
  constructor(readonly dir: string) {
    if (process.env.NODE_ENV === 'production' || process.env.VERCEL) throw new Error('Le stockage local est refusé en production.');
    if (!dir) throw new Error('STUDIO_LOCAL_DIR manque.');
    super(new FolderBackend(path.resolve(dir)));
  }
}
