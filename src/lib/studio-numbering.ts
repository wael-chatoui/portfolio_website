import { followingInvoiceNumber, invoiceNumberKey, invoiceNumberParts } from './studio-invoice-policy';

// Invoice numbering without transactions: pure functions, safe to import from the UI.
// A number is never reused. The next one follows the last of the profile, or the highest of the records and the PDF names.

/** Names of PDFs that count for numbering: INV023.pdf, INV-0012.pdf. */
export const pdfNumberPattern = /^INV-?\d{3,}\.pdf$/;
const seriesPattern = /^INV[^A-Za-z0-9]*$/i;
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
  /** `invoiceNumber` of every created invoice, including unreadable ones. A draft has none, whatever was typed in it. */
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

/** The number the next one follows: the last of the profile, raised to the highest known one when it belongs to the INV series. */
export function lastInvoiceNumber(sources: NumberSources): string {
  const highest = currentSequence(sources);
  const parts = invoiceNumberParts(sources.lastNumber || '');
  if (!parts) return formatInvoiceNumber(highest);
  return seriesPattern.test(parts.prefix) && parts.number < highest ? parts.prefix + String(highest).padStart(parts.digits.length, '0') : sources.lastNumber!;
}
/** The number a new invoice takes, announced and given by this same rule: `INV023` after INV022. Null only when the series is exhausted. */
export function nextInvoiceNumber(sources: NumberSources, after = lastInvoiceNumber(sources)): string | null {
  const used = usedNumberKeys(sources);
  let candidate = followingInvoiceNumber(after);
  while (candidate && used.has(invoiceNumberKey(candidate))) candidate = followingInvoiceNumber(candidate);
  return candidate;
}

/** `AV001`, `AV002`…: the credit notes have their own series, without a gap either. It never touches the counter of the invoices. */
export function nextCreditNumber(sources: NumberSources): string | null {
  const recorded = sources.recordNumbers.map(number => { const parts = invoiceNumberParts(number.trim()); return parts && /^AV[^A-Za-z0-9]*$/i.test(parts.prefix) ? parts.number : 0; });
  const highest = Math.max(0, ...recorded, ...sources.pdfNames.map(name => Number(name.match(/^AV-?(\d{3,8})\.pdf$/)?.[1] || 0)));
  return nextInvoiceNumber(sources, `AV${String(highest).padStart(3, '0')}`);
}

/** Numbers of the series from 1 to the current sequence that no record and no PDF carries (INV010...). */
export function missingInvoiceNumbers(sources: NumberSources): string[] {
  const present = presentSeriesNumbers(sources);
  const end = Math.min(currentSequence(sources), maxScan);
  const missing: string[] = [];
  for (let number = 1; number <= end; number += 1) if (!present.has(number)) missing.push(formatInvoiceNumber(number));
  return missing;
}

export type NumberNote = { number: string; reason: string };
/** Why some numbers carry no invoice, as kept in the billing profile. An entry broken by hand in Drive is left aside. */
export function numberNotes(raw?: string): NumberNote[] {
  let list: unknown;
  try { list = JSON.parse(raw || '[]'); } catch { return []; }
  return (Array.isArray(list) ? list : []).filter((note): note is NumberNote =>
    typeof note?.number === 'string' && !!invoiceNumberParts(note.number) && typeof note.reason === 'string' && !!note.reason.trim());
}
/** The missing numbers left to explain, and the explained ones. A number found since, because its PDF was imported, is in neither. */
export function explainMissing(missing: string[], raw?: string): { open: string[]; explained: NumberNote[] } {
  const notes = new Map(numberNotes(raw).map(note => [invoiceNumberKey(note.number), note]));
  const noteOf = (number: string) => notes.get(invoiceNumberKey(number));
  return { open: missing.filter(number => !noteOf(number)), explained: missing.flatMap(number => noteOf(number) || []) };
}

/** True when importing that number would leave numbers without an invoice before it: the counter then goes on from there. */
export function importLeavesGap(number: string, next: string | null): boolean {
  const typed = invoiceSeriesNumber(number); const expected = invoiceSeriesNumber(next || '');
  return typed !== null && expected !== null && typed > expected;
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
