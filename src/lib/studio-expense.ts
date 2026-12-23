import { invoiceCents, periodBounds, type RevenuePeriod } from './studio-collection';
import { normalizeAmount } from './studio-invoice-lines';

// Expenses of the Studio: required fields for a new one, ordering and period totals.

type ExpenseRecord = { id?: string; kind: string; data: Record<string, string> };

export const paymentModes = ['Carte', 'Virement', 'Prélèvement', 'Espèces', 'Chèque', 'Autre'];
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

/** Why a NEW expense cannot be saved, or null. Existing files without amount or date stay editable: do not use this for them. */
export function newExpenseProblem(data: Record<string, string>): { message: string } | null {
  if (!(data.amount || '').trim()) return { message: 'Renseigne le montant de la dépense.' };
  if (!isoDate.test((data.date || '').trim())) return { message: 'Renseigne la date de la dépense.' };
  return null;
}

/** Newest first; expenses without a date come last. */
export function sortExpenses<T extends ExpenseRecord>(items: T[]): T[] {
  const day = (item: T) => isoDate.test(item.data.date || '') ? item.data.date : '';
  return [...items].sort((a, b) => (day(a) ? 0 : 1) - (day(b) ? 0 : 1) || day(b).localeCompare(day(a)) || (a.id || '').localeCompare(b.id || ''));
}

/** Total and count of the dated expenses of a period, whatever their payment status. */
export function expensePeriodTotal(records: ExpenseRecord[], period: RevenuePeriod, today: string) {
  const { from, to } = periodBounds(period, today);
  let total = 0; let count = 0;
  for (const { kind, data } of records) {
    if (kind !== 'expense' || !isoDate.test(data.date || '') || data.date < from || data.date > to) continue;
    count += 1;
    total += invoiceCents(normalizeAmount(data.amount || '')) ?? 0;
  }
  return { total, count, from, to };
}

/** Invoices issued to a contact, newest first. Drafts are included, replaced invoices are not hidden here. */
export function contactInvoices<T extends ExpenseRecord>(records: T[], contactId: string): T[] {
  return records
    .filter(item => item.kind === 'invoice' && !!contactId && item.data.clientId === contactId)
    .sort((a, b) => (b.data.issueDate || b.data.date || '').localeCompare(a.data.issueDate || a.data.date || ''));
}
