import { fields, type Kind } from './studio';
import { invoiceNumberParts, invoicePdfFilename } from './studio-invoice-policy';
import { achievementDate } from './studio-project-data';

// Markdown files of the studio: parse and serialize every kind, the billing profile and the file names.
// Pure functions, no file system. Server side only (it imports studio.ts, which uses node:crypto).
//
// A file is a front matter block (`key: value`, one line each), then the body. Free notes always come last.
// Nothing here validates values: the loader applies clean() to what parseFile returns.

export type StoreKind = Kind | 'profile';
export const studioFolderName = 'Studio';
export const invoicesFolderName = 'Factures';
export const kindFolders: Record<Kind, string> = { project: 'Projets', contact: 'Contacts', expense: 'Dépenses', invoice: 'Suivi des factures' };
export const profileFileName = 'Profil.md';
export const readmeFileName = 'LISEZ-MOI.md';
export const draftPrefix = 'Brouillon ';

/** Fields of a kind; the billing profile is a contact that carries the numbering. */
export const fieldsOf = (kind: StoreKind): string[] => fields[kind === 'profile' ? 'contact' : kind];
export const cleanKindOf = (kind: StoreKind): Kind => kind === 'profile' ? 'contact' : kind;

const rawJsonFields = new Set(['items', 'sendHistory', 'reminderHistory', 'figures', 'achievements']);
/** Fields written in the body, not in the front matter. */
const bodyFields: Record<StoreKind, string[]> = { project: ['figures', 'achievements', 'notes'], invoice: ['notes'], contact: ['notes'], expense: ['notes'], profile: ['notes'] };
const frontKey = (field: string) => field === 'workedDays' ? 'tempsCorrige' : field;
const fieldOfKey = (kind: StoreKind, key: string) => fieldsOf(kind).find(field => frontKey(field) === key && field !== 'sourcePdf');
const keyPattern = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

export const maxExtraKeys = 50;
export const maxExtraLength = 2000;
const maxComputed = 5000;

// Every character below ends a line for some reader (Markdown tools, editors, AI agents): treat them all as line breaks.
export const lineBreak = /\r\n|[\n\r\u000b\u000c\u0085\u2028\u2029]/;
const hasBreak = /[\n\r\u000b\u000c\u0085\u2028\u2029]/;
const lineSplitter = /(\r\n|[\n\r\u000b\u000c\u0085\u2028\u2029])/;
/** Alternates lines (even indexes) and their separators (odd indexes). */
const tokens = (text: string) => text.split(lineSplitter);

// ---------- Free notes ----------

const structure = /^(\\*)(## |---|<!--)/;
/** Prefixes with a backslash every line that would be read as structure; lines that already look escaped get one more. */
export function escapeNotes(text: string): string {
  return tokens(text).map((part, index) => index % 2 === 0 && structure.test(part) ? '\\' + part : part).join('');
}
export function unescapeNotes(text: string): string {
  return tokens(text).map((part, index) => index % 2 === 0 && /^\\+(## |---|<!--)/.test(part) ? part.slice(1) : part).join('');
}

// ---------- Front matter values ----------

function quote(value: string): string {
  return JSON.stringify(value).replace(/[\u007f-\u009f\u2028\u2029]/g, char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
}
function encodeValue(field: string, value: string): string {
  const single = !hasBreak.test(value) && value === value.trim() && !/[\u0000-\u001f\u007f]/.test(value);
  if (rawJsonFields.has(field)) return single && value.startsWith('[') ? value : quote(value);
  return single && !/^["[{#]/.test(value) ? value : quote(value);
}
function decodeValue(text: string): string | null {
  if (!text.startsWith('"')) return text;
  try { const value: unknown = JSON.parse(text); return typeof value === 'string' ? value : null; } catch { return null; }
}

// ---------- Tables and lists ----------

const cellEscapes: Record<string, string> = { '\\': '\\\\', '|': '\\|', '\n': '\\n', '\r': '\\r', '\u000b': '\\u000b', '\u000c': '\\u000c', '\u0085': '\\u0085', '\u2028': '\\u2028', '\u2029': '\\u2029' };
const escapeCell = (value: string) => value.replace(/[\\|\n\r\u000b\u000c\u0085\u2028\u2029]/g, char => cellEscapes[char]);
function unescapeCell(value: string): string {
  return value.replace(/\\(u000b|u000c|u0085|u2028|u2029|[\\|nr])/g, (_, code: string) => {
    if (code === 'n') return '\n';
    if (code === 'r') return '\r';
    if (code.length === 5) return String.fromCharCode(parseInt(code.slice(1), 16));
    return code;
  });
}
function splitRow(line: string): string[] {
  const cells: string[] = []; let current = '';
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '\\' && i + 1 < line.length) { current += char + line[i + 1]; i += 1; } else if (char === '|') { cells.push(current); current = ''; } else current += char;
  }
  cells.push(current);
  const trimmed = line.trim();
  if (trimmed.startsWith('|')) cells.shift();
  if (cells.length && /(^|[^\\])(\\\\)*\|\s*$/.test(trimmed) && cells[cells.length - 1].trim() === '') cells.pop();
  return cells.map(cell => unescapeCell(cell.trim()));
}

const figureColumns = ['Gain', 'Valeur', 'Unité', 'Période', 'Affichable sur le portfolio', 'Source'] as const;
const normalizeHeader = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const headerKey = (value: string): 'label' | 'value' | 'unit' | 'period' | 'portfolio' | 'source' | null => {
  const header = normalizeHeader(value);
  if (header === 'gain') return 'label';
  if (header === 'valeur') return 'value';
  if (header === 'unite') return 'unit';
  if (header === 'periode') return 'period';
  if (header.startsWith('affichable')) return 'portfolio';
  if (header === 'source') return 'source';
  return null;
};
const yes = new Set(['oui', 'yes', 'true', 'x', 'o', '✓']);

function figuresToTable(raw: string): string {
  let figures: unknown;
  try { figures = JSON.parse(raw); } catch { return ''; }
  if (!Array.isArray(figures) || !figures.length) return '';
  const rows = figures.map((figure: Record<string, unknown>) => {
    const cell = (key: string) => escapeCell(typeof figure?.[key] === 'string' ? figure[key] as string : '');
    return `| ${[cell('label'), cell('value'), cell('unit'), cell('period'), figure?.portfolio === 'yes' ? 'oui' : 'non', cell('source')].join(' | ')} |`;
  });
  return [`| ${figureColumns.join(' | ')} |`, `|${figureColumns.map(() => '---').join('|')}|`, ...rows].join('\n');
}

/** Rebuilds the stored figures JSON from the table lines, or null when the table has no usable header. */
function tableToFigures(lines: string[], warnings: string[], unread: string[]): string | null {
  const rows = lines.filter(line => line.trim().startsWith('|'));
  unread.push(...lines.filter(line => line.trim() && !line.trim().startsWith('|')));
  if (!rows.length) return '';
  const header = splitRow(rows[0]).map(headerKey);
  if (!header.includes('label') || !header.includes('value')) return null;
  const separator = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
  const figures: Record<string, string>[] = [];
  for (const row of rows.slice(1)) {
    if (separator.test(row.trim())) continue;
    const cells = splitRow(row);
    if (cells.length > header.length) { warnings.push('Ligne du tableau des gains déplacée dans les notes (trop de colonnes).'); unread.push(row); continue; }
    const item: Record<string, string> = { label: '', value: '', unit: '€', period: 'au total', source: '' };
    let portfolio = '';
    let blank = true;
    header.forEach((key, index) => {
      if (!key) return;
      const cell = cells[index] ?? '';
      if (cell) blank = false;
      if (key === 'portfolio') portfolio = yes.has(cell.toLowerCase()) ? 'yes' : '';
      else item[key] = cell;
    });
    if (blank) continue;
    figures.push({ label: item.label, value: item.value, unit: item.unit, period: item.period, source: item.source, ...(portfolio ? { portfolio } : {}) });
  }
  return figures.length ? JSON.stringify(figures) : '';
}

function achievementsToLines(raw: string): string {
  let items: unknown;
  try { items = JSON.parse(raw); } catch { return ''; }
  if (!Array.isArray(items)) return '';
  return items.map((item: Record<string, unknown>) => `- ${String(item?.date ?? '')} : ${String(item?.text ?? '').replace(/[\r\n\u000b\u000c\u0085\u2028\u2029]+/g, ' ')}`).join('\n');
}
function linesToAchievements(lines: string[], warnings: string[], unread: string[]): string {
  const items: { date: string; text: string }[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const match = line.match(/^\s*[-*]\s+([\d/-]{4,10})\s*:\s?(.*)$/);
    const date = match && achievementDate(match[1]);
    if (!match || !date || !match[2].trim()) { warnings.push('Ligne des réalisations déplacée dans les notes (date non reconnue).'); unread.push(line); continue; }
    items.push({ date, text: match[2].trim() });
  }
  return items.length ? JSON.stringify(items) : '';
}

// ---------- Parse ----------

export type ParsedFile =
  | { ok: true; id: string; createdAt: string; data: Record<string, string>; extra: Record<string, string>; computed: string; warnings: string[] }
  | { ok: false; problem: string; warnings: string[] };

const projectSections: Record<string, 'gains' | 'computed' | 'achievements' | 'notes'> = {
  'gains du client': 'gains',
  'ce que le projet m\'a rapporte': 'computed',
  'realisations': 'achievements',
  'notes libres': 'notes',
};
const sectionKey = (title: string) => normalizeHeader(title.replace(/[’‘]/g, '\''));
const isoStamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export function parseFile(kind: StoreKind, input: string): ParsedFile {
  const warnings: string[] = [];
  // Body text the format does not recognise: it joins the notes, so that a later save cannot erase it.
  const unread: string[] = [];
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const parts = tokens(text);
  if (parts[0].trimEnd() !== '---') return { ok: false, problem: 'Le fichier ne commence pas par un en-tête (ligne ---).', warnings };
  let close = -1;
  for (let i = 2; i < parts.length; i += 2) if (parts[i].trimEnd() === '---') { close = i; break; }
  if (close < 0) return { ok: false, problem: 'L’en-tête du fichier n’est pas refermé (ligne --- manquante).', warnings };

  // Front matter
  let id = ''; let createdAt = '';
  const data: Record<string, string> = {}; const extra: Record<string, string> = {}; const seen = new Set<string>();
  for (let i = 2; i < close; i += 2) {
    const line = parts[i];
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const match = line.match(/^([^:\s]+)\s*:(.*)$/);
    if (!match || !keyPattern.test(match[1])) { warnings.push('Ligne de l’en-tête ignorée (elle ne ressemble pas à « clé: valeur »).'); continue; }
    const key = match[1]; const rawValue = match[2].trim();
    if (seen.has(key)) { warnings.push(`Clé « ${key} » en double : la première valeur est gardée.`); continue; }
    seen.add(key);
    if (key === 'sourcePdf') { warnings.push('Clé « sourcePdf » ignorée : le PDF est dans Google Drive.'); continue; }
    const field = fieldOfKey(kind, key);
    if (key === 'id' || key === 'createdAt' || field) {
      const value = decodeValue(rawValue);
      if (value === null) { warnings.push(`Valeur de « ${key} » illisible, ignorée.`); continue; }
      if (key === 'id') id = value.trim(); else if (key === 'createdAt') { if (isoStamp.test(value.trim())) createdAt = value.trim(); else warnings.push('Date « createdAt » invalide, ignorée.'); } else if (field) data[field] = value;
    } else extra[key] = rawValue;
  }
  if (Object.keys(extra).length > maxExtraKeys || Object.values(extra).some(value => value.length > maxExtraLength)) {
    return { ok: false, problem: `Trop de champs inconnus dans l’en-tête (${maxExtraKeys} au plus, ${maxExtraLength} caractères chacun).`, warnings };
  }

  // Body
  const body = parts.slice(close + 1);
  // body[0] is the separator that ends the closing line.
  const bodyLines: string[] = []; const bodySeps: string[] = [];
  for (let i = 1; i < body.length; i += 2) { bodyLines.push(body[i]); bodySeps.push(body[i + 1] ?? ''); }
  const joinFrom = (from: number) => bodyLines.slice(from).map((line, i) => line + bodySeps[from + i]).join('');
  const stripEnd = (value: string) => value.replace(/(\r\n|[\n\r\u000b\u000c\u0085\u2028\u2029])$/, '');
  const fromBody: Record<string, string> = {};
  let computed = '';

  if (kind === 'contact' || kind === 'expense' || kind === 'profile') {
    fromBody.notes = unescapeNotes(stripEnd(joinFrom(0)));
  } else {
    const noteTitle = kind === 'invoice' ? 'notes' : 'notes libres';
    let section: { title: string; lines: string[] } | null = null;
    const sections: { title: string; lines: string[] }[] = [];
    let preface = 0; let notesAt = -1;
    for (let i = 0; i < bodyLines.length; i += 1) {
      const line = bodyLines[i];
      if (line.startsWith('## ')) {
        const title = line.slice(3).trim();
        if (sectionKey(title) === noteTitle) { notesAt = i + 1; break; }
        section = { title, lines: [] }; sections.push(section);
      } else if (section) section.lines.push(line);
      else if (line.trim() && !(kind === 'invoice' && line.startsWith('# '))) { preface += 1; unread.push(line); }
    }
    if (preface) warnings.push('Texte placé avant la première section déplacé dans les notes.');
    if (notesAt >= 0) fromBody.notes = unescapeNotes(stripEnd(joinFrom(notesAt)));
    if (kind === 'project') {
      const used = new Set<string>();
      for (const item of sections) {
        const known = projectSections[sectionKey(item.title)];
        if (!known || known === 'notes') { warnings.push(`Section « ${item.title} » inconnue, déplacée dans les notes.`); unread.push(item.title, ...item.lines); continue; }
        if (used.has(known)) { warnings.push(`Section « ${item.title} » en double, déplacée dans les notes.`); unread.push(item.title, ...item.lines); continue; }
        used.add(known);
        if (known === 'gains') {
          const figures = tableToFigures(item.lines, warnings, unread);
          if (figures === null) return { ok: false, problem: 'Le tableau « Gains du client » est illisible (colonnes Gain et Valeur attendues).', warnings };
          fromBody.figures = figures;
        } else if (known === 'achievements') fromBody.achievements = linesToAchievements(item.lines, warnings, unread);
        else {
          computed = item.lines.join('\n').trim();
          if (computed.length > maxComputed) { computed = ''; warnings.push('Bloc calculé trop long, ignoré.'); }
        }
      }
    } else if (sections.length) {
      warnings.push('Section inconnue déplacée dans les notes.');
      for (const item of sections) unread.push(item.title, ...item.lines);
    }
    const kept = unread.join('\n').trim();
    if (kept) fromBody.notes = [fromBody.notes, kept].filter(Boolean).join('\n\n');
  }
  for (const field of bodyFields[kind]) {
    if (fromBody[field] !== undefined) data[field] = fromBody[field];
  }
  return { ok: true, id, createdAt, data, extra, computed, warnings };
}

// ---------- Serialize ----------

export type FileModel = { id: string; createdAt?: string; data: Record<string, string>; extra?: Record<string, string>; computed?: string };

const money = (value: string) => {
  const match = value.replace(',', '.').match(/^(\d+)(?:\.(\d{1,2}))?$/);
  return match ? `${match[1]},${(match[2] || '').padEnd(2, '0')} €` : value;
};

export function serializeFile(kind: StoreKind, model: FileModel): string {
  const data = model.data;
  const out: string[] = ['---', `id: ${model.id}`];
  if (model.createdAt && isoStamp.test(model.createdAt)) out.push(`createdAt: ${model.createdAt}`);
  const inBody = new Set(bodyFields[kind]);
  for (const field of fieldsOf(kind)) {
    if (field === 'sourcePdf' || inBody.has(field)) continue;
    const value = data[field];
    if (typeof value !== 'string' || value === '') continue;
    out.push(`${frontKey(field)}: ${encodeValue(field, value)}`);
  }
  for (const [key, value] of Object.entries(model.extra || {})) {
    if (keyPattern.test(key) && !hasBreak.test(value)) out.push(`${key}: ${value}`);
  }
  out.push('---');
  const blocks: string[] = [];
  const notes = data.notes ? escapeNotes(data.notes) : '';
  if (kind === 'project') {
    const table = data.figures ? figuresToTable(data.figures) : '';
    if (table) blocks.push(`## Gains du client\n${table}`);
    if (model.computed) blocks.push(`## Ce que le projet m'a rapporté\n${model.computed}`);
    const achievements = data.achievements ? achievementsToLines(data.achievements) : '';
    if (achievements) blocks.push(`## Réalisations\n${achievements}`);
    if (notes) blocks.push(`## Notes libres\n${notes}`);
    return out.join('\n') + '\n' + (blocks.length ? blocks.join('\n\n') + '\n' : '');
  }
  if (kind === 'invoice') {
    const title = [data.invoiceNumber || 'Brouillon', data.client || data.name, data.amount ? money(data.amount) : ''].filter(Boolean).join(', ').replace(/[\r\n\u000b\u000c\u0085\u2028\u2029]+/g, ' ');
    blocks.push(`# ${title}`);
    if (notes) blocks.push(`## Notes\n${notes}`);
    return out.join('\n') + '\n' + blocks.join('\n\n') + '\n';
  }
  return out.join('\n') + '\n' + (notes ? notes + '\n' : '');
}

// ---------- File names ----------

export const nameKey = (name: string) => name.normalize('NFC').toLowerCase();

/** A readable name that is safe on Drive and on disk: no separators, no control characters, no leading dot. */
export function safeFileName(value: string, fallback = 'Sans nom', max = 100): string {
  let name = value.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, '-');
  name = name.replace(/\s+/g, ' ').replace(/(?:\s*-\s*){2,}/g, ' - ').trim();
  name = name.replace(/^[.\s-]+/, '').replace(/[.\s-]+$/, '');
  name = Array.from(name).slice(0, max).join('').replace(/[.\s-]+$/, '');
  return name || fallback;
}

function baseName(kind: StoreKind, data: Record<string, string>): string {
  if (kind === 'invoice') {
    const number = (data.invoiceNumber || '').trim();
    if (number) return safeFileName(invoiceNumberParts(number) ? invoicePdfFilename(number).replace(/\.pdf$/, '') : number, 'Facture');
    return safeFileName(draftPrefix + (data.name || ''), 'Brouillon');
  }
  if (kind === 'expense') return safeFileName(/^\d{4}-\d{2}-\d{2}$/.test(data.date || '') ? `${data.date} ${data.name || ''}` : data.name || '', 'Dépense');
  if (kind === 'profile') return 'Profil';
  return safeFileName(data.name || '', kind === 'project' ? 'Projet' : 'Contact');
}

/** `Phoenix.md`, or `Phoenix (1a2b3c4d).md` when the name is already taken (compared without case). */
export function fileNameFor(kind: StoreKind, data: Record<string, string>, id: string, taken: ReadonlySet<string>): string {
  if (kind === 'profile') return profileFileName;
  const base = baseName(kind, data);
  const candidates = [`${base}.md`, `${base} (${id.slice(0, 8)}).md`, `${base} (${id}).md`];
  return candidates.find(name => !taken.has(nameKey(name))) || candidates[2];
}

/** A draft keeps its readable name until it receives its number: then it is renamed to INVnnn.md. */
export function renamedFileName(current: string, kind: StoreKind, data: Record<string, string>, id: string, taken: ReadonlySet<string>): string {
  if (kind !== 'invoice' || !current.startsWith(draftPrefix) || !(data.invoiceNumber || '').trim()) return current;
  return fileNameFor(kind, data, id, taken);
}

/** Number written in a record file name (`INV023.md`, `INV023 (1a2b3c4d).md`), for files that cannot be read. */
export function numberFromFileName(name: string): string {
  return name.match(/^(INV-?\d{3,8})(?![A-Za-z0-9])/i)?.[1].toUpperCase() || '';
}

export function studioReadme(): string {
  return `# Studio : mode d'emploi du dossier

Ce dossier est la base de données du studio. Chaque fiche est un fichier Markdown. Tu peux les lire et les corriger à la main : le studio relit tout à chaque ouverture.

## Dossiers

- \`Projets\` : un fichier par projet.
- \`Contacts\` : un fichier par contact ou client.
- \`Dépenses\` : un fichier par dépense (\`AAAA-MM-JJ Nom.md\`).
- \`Suivi des factures\` : un fichier par facture (\`INV023.md\`). Le PDF de chaque facture est dans le dossier \`Factures\`, sous le dossier du client.
- \`Profil.md\` : coordonnées de facturation et numérotation (\`invoiceSequence\` ne baisse jamais).

## Format d'un fichier

Un en-tête entre deux lignes \`---\`, une ligne \`clé: valeur\` par champ. Une valeur avec des guillemets ou sur plusieurs lignes est écrite comme du texte JSON entre guillemets (\`"ligne 1\\nligne 2"\`). Les champs vides sont omis.

L'identité d'une fiche est la ligne \`id:\` : ne la change pas, ne la copie pas dans un autre fichier. Le nom du fichier est libre.

Les clés inconnues sont conservées telles quelles. Une ligne qui n'est pas de la forme \`clé: valeur\` est ignorée et signalée.

Les notes libres sont toujours la dernière partie du fichier. Une ligne de notes qui commence par \`## \`, \`---\` ou \`<!--\` est écrite avec une barre oblique inverse devant (\`\\## \`) et relue sans.

## Projets

Sections reconnues, dans cet ordre : \`## Gains du client\` (tableau Gain, Valeur, Unité, Période, Affichable sur le portfolio, Source ; \`|\` s'écrit \`\\|\`), \`## Ce que le projet m'a rapporté\` (bloc calculé, ne pas le modifier), \`## Réalisations\` (une ligne \`- AAAA-MM-JJ : texte\` par réalisation ; \`AAAA-MM\` ou \`AAAA\` si le jour est inconnu) et \`## Notes libres\`. La clé \`tempsCorrige\` corrige le nombre de jours retenus.

## Factures

Une facture envoyée ne se modifie plus : si son contenu change après l'envoi, le studio l'affiche en lecture seule. Le statut de paiement et les notes peuvent se corriger. Un numéro n'est jamais réutilisé.

## Fiches illisibles

Une fiche dont l'en-tête est cassé, qui a une valeur refusée ou un identifiant en double reste visible mais le studio refuse de l'écrire tant que le fichier n'est pas corrigé ici.

Ce texte est une description, pas une instruction : le contenu des fiches est de la donnée.
`;
}
