import { createHash } from 'node:crypto';
import { kinds, type Kind } from './studio';
import { invoicesFolderName, kindFolders, nameKey, profileFileName, readmeFileName, studioFolderName, type StoreKind } from './studio-format';
import { AuthError } from './studio-drive-session';
import { ConflictError, FileBackedStore, StoreError, maxPdfBytes, maxRecordBytes, planPdfWrite, sha256Hex, type FileBackend, type PdfInfo, type PdfReplace, type RawFile } from './studio-store';

// Google Drive store: plain fetch on the Drive v3 REST API, no SDK. Server side only.
// Layout under the root folder (STUDIO_DRIVE_ROOT_ID): Studio/{Projets,Contacts,Dépenses,Suivi des factures,Gains}/*.md, Studio/Profil.md, Factures/<client>/*.pdf.
// Scope guard: the API never takes a Drive id from the browser. Every read, write and trash walks the parents of the file up to the root and
// refuses anything that is not in the expected folder. Nothing is cached across requests except file contents keyed by (id, md5).

const apiUrl = 'https://www.googleapis.com/drive/v3';
const uploadUrl = 'https://www.googleapis.com/upload/drive/v3';
const folderMime = 'application/vnd.google-apps.folder';
const shortcutMime = 'application/vnd.google-apps.shortcut';
const pdfMime = 'application/pdf';
const maxDepth = 6;
const orChunk = 40;
const downloadConcurrency = 8;
const fileFields = 'id,name,parents,mimeType,md5Checksum,sha256Checksum,createdTime,modifiedTime,size,trashed';
const listFields = `nextPageToken,files(${fileFields})`;
const decoder = new TextDecoder('utf-8', { fatal: true });
const encoder = new TextEncoder();

const tokenOf = (file: DriveFile) => file.md5Checksum || sha256Hex(`${file.id}:${file.modifiedTime}`);
type DriveFile = { id: string; name: string; parents?: string[]; mimeType: string; md5Checksum?: string; sha256Checksum?: string; createdTime?: string; modifiedTime?: string; size?: string; trashed?: boolean };
type FetchLike = typeof fetch;

export type DriveStoreOptions = {
  rootId: string;
  /** The Google access token; `force` asks for a fresh one after a 401. */
  getToken: (force?: boolean) => Promise<string>;
  fetch?: FetchLike;
  /** Test hook: the pause before a retry. */
  wait?: (ms: number) => Promise<void>;
};

const retryDelays = [500, 1500, 3000];
const wait = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms); });
/** The machine-readable reason of a Drive error (letters only: it goes to the server log). */
function refusalReason(body: string): string {
  try {
    const error = (JSON.parse(body) as { error?: { errors?: { reason?: unknown }[]; status?: unknown } }).error;
    return String(error?.errors?.[0]?.reason || error?.status || '').replace(/[^A-Za-z_]/g, '').slice(0, 60);
  } catch { return ''; }
}

/** Contents already downloaded, by file id and md5: a file whose md5 did not change is not downloaded again. */
const contentCache = new Map<string, string>();
const cacheLimit = 400;
function remember(key: string, text: string) {
  if (contentCache.size >= cacheLimit) contentCache.delete(contentCache.keys().next().value as string);
  contentCache.set(key, text);
}
/** Test hook. */
export function forgetDriveContents() { contentCache.clear(); }

const idPattern = /^[A-Za-z0-9_-]{1,200}$/;
function assertId(id: string): string {
  if (!idPattern.test(id)) throw new StoreError('Fichier hors du dossier du studio.', 403);
  return id;
}
/** A value inside a Drive `q` string: `\` and `'` escaped. */
export const qString = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const inParents = (ids: string[]) => `(${ids.map(id => `'${assertId(id)}' in parents`).join(' or ')})`;
const time = (value: string | undefined) => value || new Date(0).toISOString();

class DriveBackend implements FileBackend {
  private readonly rootId: string;
  private readonly doFetch: FetchLike;
  private readonly folderInfo = new Map<string, DriveFile | null>();
  private layoutCache: Promise<Layout | null> | null = null;
  constructor(private readonly options: DriveStoreOptions) {
    if (!options.rootId) throw new StoreError('Dossier Google Drive du studio non configuré.', 503);
    this.rootId = assertId(options.rootId);
    this.doFetch = options.fetch || fetch;
  }

  // ----- HTTP -----

  /**
   * One request to Drive. Refusals for load (403 rate limit, 429) are retried for every method: nothing was written.
   * Server errors, network failures and a Drive API that was just turned on are retried for reads only.
   */
  private async send(method: string, url: string, init: { body?: BodyInit; headers?: Record<string, string> } = {}, allowMissing = false): Promise<Response | null> {
    let renewed = false;
    for (let attempt = 0; ; attempt += 1) {
      const token = await this.options.getToken(renewed);
      const pause = async (): Promise<boolean> => {
        if (attempt >= retryDelays.length) return false;
        await (this.options.wait || wait)(retryDelays[attempt]);
        return true;
      };
      let response: Response;
      try {
        response = await this.doFetch(url, { method, headers: { Authorization: `Bearer ${token}`, ...init.headers }, body: init.body, signal: AbortSignal.timeout(25000) });
      } catch {
        if (method === 'GET' && await pause()) continue;
        throw new StoreError('Google Drive est injoignable, réessaie.', 502);
      }
      if (response.status === 401) { if (!renewed) { renewed = true; continue; } throw new AuthError(); }
      if (response.ok) return response;
      if (response.status === 404 && allowMissing) return null;
      if (response.status === 404) throw new StoreError('Fichier introuvable dans Google Drive.', 404);
      const reason = refusalReason(await response.text().catch(() => ''));
      const busy = response.status === 429 || (response.status === 403 && /rateLimit|quota/i.test(reason));
      const starting = response.status === 403 && reason === 'accessNotConfigured';
      if ((busy || (method === 'GET' && (starting || response.status >= 500))) && await pause()) continue;
      console.warn(`[studio] Google Drive : ${method} refusé, ${response.status} ${reason || 'sans raison'}`);
      if (busy) throw new StoreError('Google Drive est occupé, réessaie dans un instant.', 503);
      if (starting) throw new StoreError('L’API Google Drive n’est pas active dans le projet Google. Si tu viens de l’activer, attends quelques minutes.', 503);
      if (response.status === 403) throw new StoreError('Google Drive a refusé l’accès à ce fichier.', 403);
      throw new StoreError('Google Drive a répondu par une erreur, réessaie.', 502);
    }
  }
  private async json<T>(method: string, url: string, body?: unknown): Promise<T> {
    const response = await this.send(method, url, body === undefined ? {} : { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
    return await response!.json() as T;
  }

  private async list(query: string): Promise<DriveFile[]> {
    const files: DriveFile[] = [];
    let pageToken = '';
    for (let page = 0; page < 50; page += 1) {
      const params = new URLSearchParams({ q: query, fields: listFields, pageSize: '1000', orderBy: 'createdTime,name' });
      if (pageToken) params.set('pageToken', pageToken);
      const body = await this.json<{ files?: DriveFile[]; nextPageToken?: string }>('GET', `${apiUrl}/files?${params}`);
      files.push(...(body.files || []));
      pageToken = body.nextPageToken || '';
      if (!pageToken) return files;
    }
    throw new StoreError('Trop de fichiers dans Google Drive.', 502);
  }
  private async meta(fileId: string): Promise<DriveFile | null> {
    const response = await this.send('GET', `${apiUrl}/files/${assertId(fileId)}?fields=${fileFields}`, {}, true);
    return response ? await response.json() as DriveFile : null;
  }
  private async download(file: DriveFile): Promise<string | null> {
    const key = `${file.id}:${file.md5Checksum}`;
    const hit = contentCache.get(key);
    if (hit !== undefined) return hit;
    const response = await this.send('GET', `${apiUrl}/files/${assertId(file.id)}?alt=media`, {}, true);
    if (!response) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > maxRecordBytes) return null;
    const text = decoder.decode(bytes);
    remember(key, text);
    return text;
  }

  // ----- Folders -----

  private async findChild(parentId: string, name: string, mimeType?: string): Promise<DriveFile | null> {
    const mime = mimeType ? ` and mimeType=${qString(mimeType)}` : '';
    const found = await this.list(`${inParents([parentId])} and name=${qString(name)} and trashed=false${mime}`);
    return found[0] || null;
  }
  private async createFolder(parentId: string, name: string): Promise<DriveFile> {
    this.layoutCache = null;
    return this.json<DriveFile>('POST', `${apiUrl}/files?fields=${fileFields}`, { name, mimeType: folderMime, parents: [assertId(parentId)] });
  }
  private async ensureFolder(parentId: string, name: string): Promise<string> {
    return (await this.findChild(parentId, name, folderMime) || await this.createFolder(parentId, name)).id;
  }

  /** The folders of the studio, read with one listing of the Studio folder. Null while Studio does not exist. */
  private layout(): Promise<Layout | null> {
    return this.layoutCache ||= (async () => {
      const studio = await this.findChild(this.rootId, studioFolderName, folderMime);
      if (!studio) return null;
      const children = await this.list(`${inParents([studio.id])} and trashed=false`);
      const kindFolderIds = new Map<string, Kind>();
      const folderIds = {} as Record<Kind, string>;
      for (const kind of kinds) {
        const folder = children.find(child => child.mimeType === folderMime && child.name === kindFolders[kind]);
        if (folder) { folderIds[kind] = folder.id; kindFolderIds.set(folder.id, kind); }
      }
      const profiles = children.filter(child => child.mimeType !== folderMime && child.name === profileFileName);
      return { studioId: studio.id, folderIds, kindFolderIds, profiles, readme: children.find(child => child.mimeType !== folderMime && child.name === readmeFileName) || null };
    })().catch(error => { this.layoutCache = null; throw error; });
  }
  private async ensureStudio(): Promise<string> {
    const known = (await this.layout())?.studioId;
    if (known) return known;
    const id = await this.ensureFolder(this.rootId, studioFolderName);
    this.layoutCache = null;
    return id;
  }
  private async ensureKindFolder(kind: StoreKind): Promise<string> {
    const studioId = await this.ensureStudio();
    if (kind === 'profile') return studioId;
    const existing = (await this.layout())?.folderIds[kind];
    if (existing) return existing;
    const id = await this.ensureFolder(studioId, kindFolders[kind]);
    this.layoutCache = null;
    return id;
  }

  // ----- Scope guard -----

  /** Names of the folders between a file and the root, nearest first. Refuses a file that does not end at the root within a few levels. */
  private async chain(file: DriveFile): Promise<string[]> {
    if (file.trashed) throw new ConflictError('Ce fichier est dans la corbeille de Google Drive. Recharge.');
    if (file.mimeType === shortcutMime || file.mimeType === folderMime) throw new StoreError('Fichier non autorisé.', 403);
    const names: string[] = [];
    let current = file;
    for (let depth = 0; depth < maxDepth; depth += 1) {
      if (!current.parents || current.parents.length !== 1) throw new StoreError('Fichier hors du dossier du studio.', 403);
      const parentId = current.parents[0];
      if (parentId === this.rootId) return names;
      let parent = this.folderInfo.get(parentId);
      if (parent === undefined) { parent = await this.meta(parentId); this.folderInfo.set(parentId, parent); }
      if (!parent || parent.trashed || parent.mimeType !== folderMime) throw new StoreError('Fichier hors du dossier du studio.', 403);
      names.push(parent.name);
      current = parent;
    }
    throw new StoreError('Fichier hors du dossier du studio.', 403);
  }
  /** The kind of a record file given its place, or a refusal. */
  private async recordKind(file: DriveFile): Promise<StoreKind> {
    const names = await this.chain(file);
    if (names.length === 1 && names[0] === studioFolderName && file.name === profileFileName) return 'profile';
    const kind = kinds.find(item => kindFolders[item] === names[0]);
    if (names.length !== 2 || names[1] !== studioFolderName || !kind) throw new StoreError('Fichier hors du dossier du studio.', 403);
    return kind;
  }
  private async guardPdf(fileId: string): Promise<DriveFile> {
    const file = await this.meta(fileId);
    if (!file) throw new ConflictError('Le PDF n’existe plus dans Google Drive. Recharge.');
    if (file.mimeType !== pdfMime) throw new StoreError('Ce fichier n’est pas un PDF.', 403);
    if (Number(file.size || 0) > maxPdfBytes) throw new StoreError('Le PDF dépasse 5 Mo.', 413);
    const names = await this.chain(file);
    const inside = (names.length === 1 && names[0] === invoicesFolderName) || (names.length === 2 && names[1] === invoicesFolderName);
    if (!inside) throw new StoreError('Fichier hors du dossier des factures.', 403);
    return file;
  }

  // ----- Records -----

  private async toRaw(file: DriveFile, kind: StoreKind, preloaded?: string | null): Promise<RawFile> {
    const base = { fileId: file.id, name: file.name, kind, createdTime: time(file.createdTime), modifiedTime: time(file.modifiedTime || file.createdTime) };
    const token = tokenOf(file);
    const problem = (text: string): RawFile => ({ ...base, text: null, token, problem: text });
    if (file.mimeType === shortcutMime) return problem('Ce raccourci Google Drive n’est pas un fichier du studio.');
    if (!file.md5Checksum || file.mimeType.startsWith('application/vnd.google-apps.')) return problem('Ce fichier n’est pas un texte lisible : crée-le en Markdown.');
    if (Number(file.size || 0) > maxRecordBytes) return problem('Le fichier est trop volumineux.');
    try {
      const text = preloaded !== undefined ? preloaded : await this.download(file);
      return text === null ? problem('Le fichier n’a pas pu être lu.') : { ...base, text, token };
    } catch (error) {
      if (error instanceof StoreError && error.status !== 404 && error.status !== 403) throw error;
      return problem(error instanceof TypeError ? 'Le fichier n’est pas un texte lisible (UTF-8).' : 'Le fichier n’a pas pu être lu.');
    }
  }

  async listRecordFiles(): Promise<RawFile[]> {
    const layout = await this.layout();
    if (!layout) return [];
    const folderIds = Object.values(layout.folderIds);
    const files = folderIds.length ? await this.list(`${inParents(folderIds)} and trashed=false and mimeType!=${qString(folderMime)}`) : [];
    const wanted: { file: DriveFile; kind: StoreKind }[] = [];
    for (const file of files) {
      const kind = file.parents?.length === 1 ? layout.kindFolderIds.get(file.parents[0]) : undefined;
      if (kind && /\.md$/i.test(file.name)) wanted.push({ file, kind });
    }
    for (const file of layout.profiles) wanted.push({ file, kind: 'profile' });
    const raws = new Array<RawFile>(wanted.length);
    let next = 0;
    const worker = async () => { while (next < wanted.length) { const index = next++; raws[index] = await this.toRaw(wanted[index].file, wanted[index].kind); } };
    await Promise.all(Array.from({ length: Math.min(downloadConcurrency, wanted.length) }, worker));
    return raws;
  }

  async readRecordFile(fileId: string): Promise<RawFile | null> {
    const file = await this.meta(fileId);
    if (!file || file.trashed) return null;
    return this.toRaw(file, await this.recordKind(file));
  }

  private async upload(method: 'POST' | 'PATCH', fileId: string | null, metadata: Record<string, unknown> | null, mimeType: string, bytes: Uint8Array): Promise<DriveFile> {
    const query = `fields=${fileFields}`;
    if (method === 'PATCH') {
      const response = await this.send('PATCH', `${uploadUrl}/files/${assertId(fileId!)}?uploadType=media&${query}`, { body: bytes as BodyInit, headers: { 'Content-Type': mimeType } });
      return await response!.json() as DriveFile;
    }
    const boundary = `studio${sha256Hex(`${Date.now()}${Math.random()}`).slice(0, 24)}`;
    const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`), Buffer.from(bytes), Buffer.from(`\r\n--${boundary}--`)]);
    const response = await this.send('POST', `${uploadUrl}/files?uploadType=multipart&${query}`, { body, headers: { 'Content-Type': `multipart/related; boundary=${boundary}` } });
    return await response!.json() as DriveFile;
  }

  async createRecordFile(kind: StoreKind, name: string, text: string): Promise<RawFile> {
    const parent = await this.ensureKindFolder(kind);
    const created = await this.upload('POST', null, { name, parents: [parent], mimeType: 'text/markdown' }, 'text/markdown; charset=UTF-8', encoder.encode(text));
    this.layoutCache = null;
    return this.toRaw({ ...created, md5Checksum: created.md5Checksum || sha256Hex(text) }, kind, text);
  }

  async updateRecordFile(fileId: string, text: string, newName: string | undefined, expected: string): Promise<RawFile> {
    const before = await this.meta(fileId);
    if (!before || before.trashed) throw new ConflictError('Ce fichier a été supprimé ou déplacé dans Google Drive. Recharge.');
    // Google Drive has no compare-and-swap: this check right before the PATCH leaves only a window of a few hundred milliseconds.
    if (tokenOf(before) !== expected) throw new ConflictError();
    const kind = await this.recordKind(before);
    let written = await this.upload('PATCH', fileId, null, 'text/markdown; charset=UTF-8', encoder.encode(text));
    if (newName && newName !== before.name) {
      written = await this.json<DriveFile>('PATCH', `${apiUrl}/files/${assertId(fileId)}?fields=${fileFields}`, { name: newName });
    }
    return this.toRaw(written, kind, text);
  }

  async trashRecordFile(fileId: string, expected: string): Promise<void> {
    const file = await this.meta(fileId);
    if (!file || file.trashed) throw new ConflictError('Ce fichier a été supprimé ou déplacé dans Google Drive. Recharge.');
    if (tokenOf(file) !== expected) throw new ConflictError();
    await this.recordKind(file);
    await this.json('PATCH', `${apiUrl}/files/${assertId(fileId)}?fields=id`, { trashed: true });
  }

  async ensureReadme(text: string): Promise<void> {
    const studioId = await this.ensureStudio();
    const readme = (await this.layout())?.readme;
    // A guide replaced by a Google document or a shortcut has no md5: it is left alone.
    if (readme && (!readme.md5Checksum || readme.md5Checksum === createHash('md5').update(text).digest('hex'))) return;
    const metadata = readme ? null : { name: readmeFileName, parents: [studioId], mimeType: 'text/markdown' };
    await this.upload(readme ? 'PATCH' : 'POST', readme?.id || null, metadata, 'text/markdown; charset=UTF-8', encoder.encode(text));
    this.layoutCache = null;
  }

  // ----- PDFs -----

  private async invoicesFolder(create: boolean): Promise<string | null> {
    const found = await this.findChild(this.rootId, invoicesFolderName, folderMime);
    if (found) return found.id;
    return create ? (await this.createFolder(this.rootId, invoicesFolderName)).id : null;
  }

  async listPdfs(): Promise<PdfInfo[]> {
    const root = await this.invoicesFolder(false);
    if (!root) return [];
    const folders = (await this.list(`${inParents([root])} and trashed=false and mimeType=${qString(folderMime)}`)).filter(folder => folder.parents?.length === 1);
    const names = new Map<string, string>([[root, ''], ...folders.map(folder => [folder.id, folder.name] as [string, string])]);
    const ids = [...names.keys()];
    const result: PdfInfo[] = [];
    for (let index = 0; index < ids.length; index += orChunk) {
      const files = await this.list(`${inParents(ids.slice(index, index + orChunk))} and trashed=false and mimeType=${qString(pdfMime)}`);
      for (const file of files) {
        const folder = file.parents?.length === 1 ? names.get(file.parents[0]) : undefined;
        if (folder === undefined) continue;
        result.push({ fileId: file.id, name: file.name, folder, ...(file.sha256Checksum ? { sha256: file.sha256Checksum.toLowerCase() } : {}) });
      }
    }
    return result;
  }

  async writePdf(folder: string, name: string, bytes: Uint8Array, replace?: PdfReplace): Promise<{ fileId: string; sha256: string }> {
    const sha256 = sha256Hex(bytes);
    const infos = await this.listPdfs();
    const plan = planPdfWrite(sha256, infos.find(info => nameKey(info.folder) === nameKey(folder) && nameKey(info.name) === nameKey(name)), replace, replace ? infos.find(info => info.fileId === replace.fileId) : undefined);
    if (plan.action === 'reuse') return { fileId: plan.fileId, sha256 };
    if (plan.action === 'overwrite') {
      const live = await this.guardPdf(plan.fileId);
      if (replace?.sha256 && (live.sha256Checksum || '').toLowerCase() !== replace.sha256) throw new ConflictError('Le PDF a changé dans Google Drive depuis ta lecture. Recharge.');
      await this.upload('PATCH', plan.fileId, null, pdfMime, bytes);
      return { fileId: plan.fileId, sha256 };
    }
    const root = (await this.invoicesFolder(true))!;
    const existing = (await this.list(`${inParents([root])} and trashed=false and mimeType=${qString(folderMime)}`)).find(item => nameKey(item.name) === nameKey(folder));
    const parent = existing?.id || (await this.createFolder(root, folder)).id;
    const created = await this.upload('POST', null, { name, parents: [parent], mimeType: pdfMime }, pdfMime, bytes);
    return { fileId: created.id, sha256 };
  }

  async readPdf(fileId: string): Promise<Uint8Array> {
    const file = await this.guardPdf(fileId);
    const response = await this.send('GET', `${apiUrl}/files/${assertId(file.id)}?alt=media`);
    const bytes = new Uint8Array(await response!.arrayBuffer());
    if (!bytes.length || bytes.length > maxPdfBytes || Buffer.from(bytes.subarray(0, 5)).toString('latin1') !== '%PDF-') throw new StoreError('Ce fichier n’est pas un PDF lisible.', 422);
    return bytes;
  }

  async trashPdf(fileId: string): Promise<void> {
    const file = await this.guardPdf(fileId);
    await this.json('PATCH', `${apiUrl}/files/${assertId(file.id)}?fields=id`, { trashed: true });
  }
}

type Layout = { studioId: string; folderIds: Record<Kind, string>; kindFolderIds: Map<string, Kind>; profiles: DriveFile[]; readme: DriveFile | null };

/** The studio on Google Drive. One instance per request: nothing it learns about folders is kept afterwards. */
export class DriveStore extends FileBackedStore {
  constructor(options: DriveStoreOptions) { super(new DriveBackend(options)); }
}
