import { validInvoiceDate } from './studio-invoice-policy';
import { invoiceSettingKeys, invoiceSettingsProblem } from './studio-invoice-settings';
import { formatCents, linesTotal, normalizeAmount, parseLines } from './studio-invoice-lines';
import { cleanAchievements, cleanRates } from './studio-project-data';
import { gainFormatProblem, normalizeGain } from './studio-gains';
import { settingNumber, valueSettingsProblem } from './studio-value';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// Server only (node:crypto). Client code imports the helpers of studio-project-data and the other studio-* modules instead.

export const cookieName = 'studio_session';
const key = () => process.env.STUDIO_SESSION_SECRET || '';
/** The owner address comes from STUDIO_EMAIL only: nothing is hard-coded. */
export const ownerEmail = () => (process.env.STUDIO_EMAIL || '').trim().toLowerCase();
/** Local mode only: the HMAC cookie below stands in for the Google login, and never works in production or on Vercel. */
export function devAuthEnabled() { return process.env.STUDIO_DEV_AUTH === '1' && process.env.NODE_ENV !== 'production' && !process.env.VERCEL; }
export function configured() { return key().length >= 32; }
function sign(value: string) { return createHmac('sha256', key()).update('studio-dev-session:').update(ownerEmail()).update(':').update(value).digest('hex'); }
function same(a: string, b: string) { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
export function emailMatches(email: string) { const owner = ownerEmail(); return !!owner && same(createHmac('sha256', key()).update(email.trim().toLowerCase()).digest('hex'), createHmac('sha256', key()).update(owner).digest('hex')); }
export function makeSession() {
  if (!devAuthEnabled() || !configured()) throw new Error('Session locale indisponible');
  const value = `${Date.now() + 12 * 60 * 60 * 1000}.${randomBytes(24).toString('hex')}`;
  return `${value}.${sign(value)}`;
}
export function validSession(token?: string) {
  if (!devAuthEnabled() || !configured() || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || !/^[a-f0-9]{48}$/.test(parts[1])) return false;
  return Number(parts[0]) > Date.now() && same(sign(`${parts[0]}.${parts[1]}`), parts[2]);
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  return !!origin && origin === new URL(request.url).origin;
}

export const kinds = ['project', 'contact', 'invoice', 'expense', 'gain'] as const;
export type Kind = typeof kinds[number];
export const fields: Record<Kind, string[]> = {
  project: ['name', 'category', 'status', 'priority', 'next', 'nextDate', 'url', 'notes', 'rates', 'daysPerWeek', 'weeksPerYear', 'missionEnd', 'marketRate', 'achievements', 'workedDays'],
  contact: ['name', 'company', 'email', 'phone', 'status', 'next', 'nextDate', 'notes', 'legalName', 'registeredAddress', 'billingAddress', 'billingEmail', 'billingWarning', 'siren', 'siret', 'vatNumber', 'role', 'iban', 'invoiceSequence', 'invoiceLastNumber', 'driveFolder', 'urssafActivity', 'activityStart', 'acre', 'incomeTaxOption', 'alertRed', 'alertOrange', 'alertCoverage', 'daysPerWeek', 'weeksPerYear', 'marketRate', 'marketSource', 'marketDate', 'dollarValue', 'numberNotes', 'urssafDeclarations', ...invoiceSettingKeys],
  invoice: ['name', 'invoiceNumber', 'issueDate', 'issuedAt', 'dueDate', 'serviceDate', 'billingMode', 'language', 'declared', 'historical', 'numberConflict', 'clientId', 'client', 'clientAddress', 'clientAddressSource', 'clientEmail', 'clientWarning', 'clientSiren', 'clientSiret', 'clientVatNumber', 'projectId', 'items', 'amountBeforeTax', 'vat', 'amount', 'date', 'status', 'paidAt', 'paymentUnconfirmed', 'unsent', 'sentAt', 'sendHistory', 'reminderHistory', 'issuedDigest', 'sourceName', 'sourceSha256', 'sourcePdf', 'pdfFileId', 'pdfSha256', 'pdfDigest', 'taxRegime', 'discountTerms', 'latePenalty', 'recoveryTerms', 'purchaseOrder', 'seller', 'sellerAddress', 'siren', 'sellerSiret', 'iban', 'replacesInvoiceId', 'replacesInvoiceNumber', 'replacesInvoiceDate', 'replacesInvoiceDueDate', 'creditsInvoiceId', 'creditsInvoiceNumber', 'creditsInvoiceDate', 'deductsCreditId', 'deductsCreditNumber', 'deductsCreditDate', 'deductedAmount', 'paymentTerms', 'paymentLine', 'thanks', 'paymentMethod', 'notes'],
  expense: ['name', 'category', 'amount', 'date', 'status', 'paymentMode', 'receipt', 'notes'],
  gain: ['name', 'projectId', 'type', 'proof', 'state', 'startedAt', 'endedAt', 'before', 'after', 'unit', 'unitValue', 'period', 'share', 'includedIn', 'workDays', 'hours', 'measuredAt', 'method', 'deadline', 'incident', 'quote', 'quoteAuthor', 'quoteDate', 'publicOk', 'approvedBy', 'approvedAt', 'notes'],
};
/** Largest accepted length of each field; everything not listed is capped at 300 characters. */
export function fieldLimit(field: string): number {
  if (field === 'sourcePdf') return 2800000;
  // The notes of the billing profile are not checked here: a value broken by hand in Drive must not block the invoices.
  if (['items', 'sendHistory', 'reminderHistory', 'rates', 'achievements', 'numberNotes', 'urssafDeclarations'].includes(field)) return 30000;
  if (field === 'notes') return 4000;
  if (field === 'method' || field === 'quote') return 1000;
  if (field === 'workedDays') return 30;
  return 300;
}
export function clean(kind: Kind, value: unknown): Record<string, string> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>; const result: Record<string, string> = {};
  for (const field of fields[kind]) {
    const v = input[field] ?? '';
    if (typeof v !== 'string' || v.length > fieldLimit(field)) return null;
    result[field] = v.trim();
  }
  if (!result.name) return null;
  if ((kind === 'project' || kind === 'contact') && result.nextDate && !validInvoiceDate(result.nextDate)) return null;
  if (kind === 'project') {
    const rates = cleanRates(result.rates);
    if (rates === null) return null;
    result.rates = rates;
    for (const field of ['daysPerWeek', 'weeksPerYear', 'marketRate'] as const) if (result[field] && settingNumber(field, result[field]) === null) return null;
    if (result.missionEnd && !validInvoiceDate(result.missionEnd)) return null;
    const achievements = cleanAchievements(result.achievements);
    if (achievements === null) return null;
    result.achievements = achievements;
    if (result.workedDays) {
      if (!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(result.workedDays)) return null;
      result.workedDays = result.workedDays.replace(',', '.');
    }
  }
  if (kind === 'gain') {
    if (gainFormatProblem(result)) return null;
    result.projectId = result.projectId.toLowerCase(); result.includedIn = result.includedIn.toLowerCase();
    return normalizeGain(result);
  }
  if (kind === 'contact') {
    if (valueSettingsProblem(result) || invoiceSettingsProblem(result)) return null;
    if (!['', 'bic', 'bnc'].includes(result.urssafActivity) || !['', 'yes'].includes(result.acre) || !['', 'yes'].includes(result.incomeTaxOption)) return null;
    if (result.activityStart && !validInvoiceDate(result.activityStart)) return null;
  }
  if (kind === 'expense' && result.paymentMode && !['Carte', 'Virement', 'Prélèvement', 'Espèces', 'Chèque', 'Autre'].includes(result.paymentMode)) return null;
  if (kind === 'invoice' && result.paymentMethod && !['Virement', 'Carte', 'Chèque', 'Espèces', 'Autre'].includes(result.paymentMethod)) return null;
  if (kind === 'invoice' && result.language && !['fr','en'].includes(result.language)) return null;
  if (kind === 'invoice' && result.billingMode && !['services','daily'].includes(result.billingMode)) return null;
  if (kind === 'invoice' && (!['', 'yes'].includes(result.declared) || !['', 'yes'].includes(result.unsent))) return null;
  if (kind === 'invoice') for (const field of ['replacesInvoiceId', 'creditsInvoiceId', 'deductsCreditId']) result[field] = result[field].toLowerCase();
  if (kind === 'invoice' && result.sendHistory) {
    let history: unknown;
    try { history = JSON.parse(result.sendHistory); } catch { return null; }
    if (!Array.isArray(history) || history.length > 2000 || history.some(day => typeof day !== 'string' || !validInvoiceDate(day))) return null;
    result.sendHistory = JSON.stringify([...new Set(history)].sort());
  }
  if (kind === 'invoice' && result.reminderHistory) {
    let history: unknown;
    try { history = JSON.parse(result.reminderHistory); } catch { return null; }
    if (!Array.isArray(history) || history.length > 2000 || history.some(day => typeof day !== 'string' || !validInvoiceDate(day))) return null;
    result.reminderHistory = JSON.stringify([...new Set(history)].sort());
  }
  if (kind === 'invoice' && result.items) {
    const lines = parseLines(result.items); const total = lines && linesTotal(lines);
    if (!lines || total === null || !result.amount || formatCents(total) !== formatCents(Math.round(Number(result.amount.replace(',', '.')) * 100))) return null;
  }
  if (kind === 'expense' && result.amount) result.amount = normalizeAmount(result.amount);
  for (const field of ['amount', 'amountBeforeTax', 'vat', 'deductedAmount']) if (result[field] && !/^\d{1,9}(?:[.,]\d{1,2})?$/.test(result[field])) return null;
  for (const field of ['date', 'issueDate', 'serviceDate', 'dueDate', 'paidAt', 'sentAt', 'creditsInvoiceDate', 'deductsCreditDate']) if (result[field] && !/^\d{4}-\d{2}-\d{2}$/.test(result[field])) return null;
  if (kind === 'invoice' && result.amount && result.amountBeforeTax && result.vat) {
    const cents = (value: string) => { const [whole, fraction = ''] = value.replace(',', '.').split('.'); return Number(whole) * 100 + Number((fraction + '00').slice(0, 2)); };
    if (cents(result.amountBeforeTax) + cents(result.vat) !== cents(result.amount)) return null;
  }
  return result;
}
