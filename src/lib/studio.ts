import { Pool } from 'pg';
import { validInvoiceDate } from './studio-invoice-policy';
import { formatCents, linesTotal, parseLines } from './studio-invoice-lines';
import { cleanFigures } from './studio-project-data';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

declare global { var studioPool: Pool | undefined }
export function databaseUrl() { return process.env.STUDIO_DATABASE_DATABASE_URL || process.env.STUDIO_DATABASE_URL || ''; }
export function db() {
  if (!databaseUrl()) throw new Error('Base de données non configurée');
  return globalThis.studioPool ??= new Pool({ connectionString: databaseUrl(), max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 5000 });
}

export const cookieName = 'studio_session';
const key = () => process.env.STUDIO_SESSION_SECRET || '';
export function configured() { return (process.env.STUDIO_PASSWORD || '').length >= 16 && key().length >= 32 && !!databaseUrl(); }
const ownerEmail = () => (process.env.STUDIO_EMAIL || 'chatoui.wael40@gmail.com').trim().toLowerCase();
function sign(value: string) { return createHmac('sha256', key()).update(ownerEmail()).update(':').update(process.env.STUDIO_PASSWORD || '').update(':').update(value).digest('hex'); }
function same(a: string, b: string) { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
export function passwordMatches(password: string) { return same(createHmac('sha256', key()).update(password).digest('hex'), createHmac('sha256', key()).update(process.env.STUDIO_PASSWORD || '').digest('hex')); }
export function emailMatches(email: string) { return same(createHmac('sha256', key()).update(email.trim().toLowerCase()).digest('hex'), createHmac('sha256', key()).update(ownerEmail()).digest('hex')); }
export function makeSession() { const value = `${Date.now() + 12 * 60 * 60 * 1000}.${randomBytes(24).toString('hex')}`; return `${value}.${sign(value)}`; }
export function validSession(token?: string) {
  if (!configured() || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || !/^[a-f0-9]{48}$/.test(parts[1])) return false;
  return Number(parts[0]) > Date.now() && same(sign(`${parts[0]}.${parts[1]}`), parts[2]);
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  return !!origin && origin === new URL(request.url).origin;
}

export const kinds = ['project', 'contact', 'invoice', 'expense'] as const;
export type Kind = typeof kinds[number];
export const fields: Record<Kind, string[]> = {
  project: ['name', 'category', 'status', 'priority', 'next', 'url', 'notes', 'figures'],
  contact: ['name', 'company', 'email', 'phone', 'status', 'next', 'notes', 'legalName', 'registeredAddress', 'billingAddress', 'billingEmail', 'billingWarning', 'siren', 'siret', 'vatNumber', 'role', 'iban', 'invoiceSequence', 'invoiceLastNumber'],
  invoice: ['name', 'language', 'billingMode', 'declared', 'issueDate', 'issuedAt', 'historical', 'numberConflict', 'sourceName', 'sourceSha256', 'sourcePdf', 'paymentUnconfirmed', 'taxRegime', 'discountTerms', 'latePenalty', 'recoveryTerms', 'purchaseOrder', 'invoiceNumber', 'items', 'clientId', 'client', 'clientAddress', 'clientAddressSource', 'clientEmail', 'clientWarning', 'clientSiren', 'clientSiret', 'clientVatNumber', 'seller', 'sellerAddress', 'siren', 'sellerSiret', 'iban', 'serviceDate', 'dueDate', 'amountBeforeTax', 'vat', 'amount', 'date', 'status', 'paidAt', 'unsent', 'sentAt', 'sendHistory', 'replacesInvoiceId', 'replacesInvoiceNumber', 'replacesInvoiceDate', 'replacesInvoiceDueDate', 'paymentTerms', 'notes'],
  expense: ['name', 'category', 'amount', 'date', 'status', 'notes'],
};
export function clean(kind: Kind, value: unknown): Record<string, string> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>; const result: Record<string, string> = {};
  for (const field of fields[kind]) {
    const v = input[field] ?? '';
    if (typeof v !== 'string' || v.length > (field === 'sourcePdf' ? 2800000 : ['items', 'sendHistory', 'figures'].includes(field) ? 30000 : field === 'notes' ? 4000 : 300)) return null;
    result[field] = v.trim();
  }
  if (!result.name) return null;
  if (kind === 'project') {
    const figures = cleanFigures(result.figures);
    if (figures === null) return null;
    result.figures = figures;
  }
  if (kind === 'invoice' && result.language && !['fr','en'].includes(result.language)) return null;
  if (kind === 'invoice' && result.billingMode && !['services','daily'].includes(result.billingMode)) return null;
  if (kind === 'invoice' && (!['', 'yes'].includes(result.declared) || !['', 'yes'].includes(result.unsent))) return null;
  if (kind === 'invoice' && result.replacesInvoiceId) result.replacesInvoiceId = result.replacesInvoiceId.toLowerCase();
  if (kind === 'invoice' && result.sendHistory) {
    let history: unknown;
    try { history = JSON.parse(result.sendHistory); } catch { return null; }
    if (!Array.isArray(history) || history.length > 2000 || history.some(day => typeof day !== 'string' || !validInvoiceDate(day))) return null;
    result.sendHistory = JSON.stringify([...new Set(history)].sort());
  }
  if (kind === 'invoice' && result.items) {
    const lines = parseLines(result.items); const total = lines && linesTotal(lines);
    if (!lines || total === null || !result.amount || formatCents(total) !== formatCents(Math.round(Number(result.amount.replace(',', '.')) * 100))) return null;
  }
  for (const field of ['amount', 'amountBeforeTax', 'vat']) if (result[field] && !/^\d{1,9}(?:[.,]\d{1,2})?$/.test(result[field])) return null;
  for (const field of ['date', 'issueDate', 'serviceDate', 'dueDate', 'paidAt', 'sentAt']) if (result[field] && !/^\d{4}-\d{2}-\d{2}$/.test(result[field])) return null;
  if (kind === 'invoice' && result.amount && result.amountBeforeTax && result.vat) {
    const cents = (value: string) => { const [whole, fraction = ''] = value.replace(',', '.').split('.'); return Number(whole) * 100 + Number((fraction + '00').slice(0, 2)); };
    if (cents(result.amountBeforeTax) + cents(result.vat) !== cents(result.amount)) return null;
  }
  return result;
}
