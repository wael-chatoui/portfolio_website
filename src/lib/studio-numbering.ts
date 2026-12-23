import { invoiceNumberKey, invoiceNumberParts } from './studio-invoice-policy';

// Invoice numbering without transactions: pure functions, safe to import from the UI.
// A number is never reused. The next one is the highest of the profile, the records and the PDF names, plus one.

/** Names of PDFs that count for numbering: INV023.pdf, INV-0012.pdf. */
export const pdfNumberPattern = /^INV-?\d{3,}\.pdf$/;
const seriesPattern = /^INV[^A-Za-z0-9]*$/i;
const maxNumber = 99999999;
const maxScan = 5000;

/** Number of an invoice of the INV series (`INV023`, `INV-0012`), or null for another series or an invalid text. */
export function invoiceSeriesNumber(value?: string): number | null {
  const parts = invoiceNumberParts((value || '').trim());
  return parts && seriesPattern.test(parts.prefix) ? parts.number : null;
}

/** Number carried by a PDF name, only when the name matches INV023.pdf / INV-0012.pdf. */
export function pdfSeriesNumber(name: string): number | null {
  if (!pdfNumberPattern.test(name)) return null;
  return invoiceSeriesNumber(name.replace(/\.pdf$/, ''));
}

export const formatInvoiceNumber = (number: number) => `INV${String(number).padStart(3, '0')}`;

export type NumberSources = {
  /** Profile `invoiceSequence`. */
  sequence?: string | number;
  /** Profile `invoiceLastNumber`. */
  lastNumber?: string;
  /** `invoiceNumber` of every invoice record, including unreadable ones. */
  recordNumbers: string[];
  /** File names of the PDFs found under the invoices folder. */
  pdfNames: string[];
};

const sequenceNumber = (value?: string | number) => /^\d{1,8}$/.test(String(value ?? '')) ? Number(value) : 0;

/** Every number key already taken: the records and the PDF names. Other series count too, so they are never duplicated. */
export function usedNumberKeys(sources: NumberSources): Set<string> {
  const used = new Set<string>();
  for (const number of sources.recordNumbers) if (number && invoiceNumberParts(number.trim())) used.add(invoiceNumberKey(number.trim()));
  for (const name of sources.pdfNames) { const number = pdfSeriesNumber(name); if (number !== null) used.add(`INV:${number}`); }
  return used;
}

/** Numbers of the INV series that exist somewhere: records and PDFs. */
export function presentSeriesNumbers(sources: NumberSources): Set<number> {
  const present = new Set<number>();
  for (const number of sources.recordNumbers) { const value = invoiceSeriesNumber(number); if (value !== null) present.add(value); }
  for (const name of sources.pdfNames) { const value = pdfSeriesNumber(name); if (value !== null) present.add(value); }
  return present;
}

/** Highest number of the INV series known anywhere: profile, records, PDFs. */
export function currentSequence(sources: NumberSources): number {
  let highest = Math.max(sequenceNumber(sources.sequence), invoiceSeriesNumber(sources.lastNumber) ?? 0);
  for (const value of presentSeriesNumbers(sources)) highest = Math.max(highest, value);
  return highest;
}

/** `INV023` when the highest known number is 22. Null only when the series is exhausted. */
export function nextInvoiceNumber(sources: NumberSources): string | null {
  const used = usedNumberKeys(sources);
  let candidate = currentSequence(sources) + 1;
  while (used.has(`INV:${candidate}`) && candidate <= maxNumber) candidate += 1;
  return candidate > maxNumber ? null : formatInvoiceNumber(candidate);
}

/** Numbers of the series from 1 to the current sequence that no record and no PDF carries (INV010...). */
export function missingInvoiceNumbers(sources: NumberSources): string[] {
  const present = presentSeriesNumbers(sources);
  const end = Math.min(currentSequence(sources), maxScan);
  const missing: string[] = [];
  for (let number = 1; number <= end; number += 1) if (!present.has(number)) missing.push(formatInvoiceNumber(number));
  return missing;
}

/** « Factures à retrouver : INV010, INV015 », or an empty string when nothing is missing. */
export function missingNumbersLabel(missing: string[], limit = 12): string {
  if (!missing.length) return '';
  const shown = missing.slice(0, limit).join(', ');
  return `Factures à retrouver : ${shown}${missing.length > limit ? ` et ${missing.length - limit} autres` : ''}`;
}

/** Summary line of the collapsible list of missing numbers on the invoices page. */
export function missingNumbersSummary(missing: string[]): string {
  return `${missing.length} ${missing.length > 1 ? 'numéros' : 'numéro'} à retrouver`;
}

// ---------- Two files with the same number ----------

export type NumberedFile = { id: string; fileId: string; number: string; createdTime: string };

const time = (value: string) => { const parsed = Date.parse(value); return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER; };
/** Negative when `a` wins over `b`: the smaller createdTime, then the smaller file id. */
export const compareNumberedFiles = (a: NumberedFile, b: NumberedFile) => time(a.createdTime) - time(b.createdTime) || (a.fileId < b.fileId ? -1 : a.fileId > b.fileId ? 1 : 0);

/** Groups of files that carry the same number key (two or more). */
export function duplicateGroups(files: NumberedFile[]): NumberedFile[][] {
  const groups = new Map<string, NumberedFile[]>();
  for (const file of files) {
    if (!file.number || !invoiceNumberParts(file.number.trim())) continue;
    const key = invoiceNumberKey(file.number.trim());
    groups.set(key, [...(groups.get(key) || []), file]);
  }
  return [...groups.values()].filter(group => group.length > 1);
}

/** For each group of duplicates, every file except the winner. The winner keeps the number; a loser takes the next one. */
export function duplicateLosers(files: NumberedFile[]): NumberedFile[] {
  return duplicateGroups(files).flatMap(group => [...group].sort(compareNumberedFiles).slice(1));
}

/** True when `mine` must give up its number because another file with the same number is older. */
export function mustGiveUp(mine: NumberedFile, files: NumberedFile[]): boolean {
  return duplicateLosers(files.filter(file => file.fileId === mine.fileId || invoiceNumberKey(file.number.trim()) === invoiceNumberKey(mine.number.trim()))).some(file => file.fileId === mine.fileId);
}
