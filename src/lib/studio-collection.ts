import { isCredit, supersededInvoiceIds } from './studio-invoice-policy';
// Cash collection and URSSAF revenue for the Studio.
// « À déclarer » (declared === 'yes') marks a real invoice that will be declared to the URSSAF. New invoices start ticked.
// Unchecked invoices are not real: they are never chased for payment nor counted as revenue to declare.

type CollectionRecord = { id?: string; kind: string; data: Record<string, string> };

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function invoiceCents(value?: string): number | null {
  const amount = (value || '').match(/^(\d{1,9})(?:[.,](\d{1,2}))?$/);
  return amount ? Number(amount[1]) * 100 + Number((amount[2] || '').padEnd(2, '0')) : null;
}

/** What an invoice is worth: its price, minus the credit note deducted from it. */
export function dueCents(data: Record<string, string>): number | null {
  const cents = invoiceCents(data.amount);
  return cents === null ? null : cents - (invoiceCents(data.deductedAmount) ?? 0);
}

export function invoicePaid(data: Record<string, string>): boolean {
  return data.paymentUnconfirmed !== 'yes' && ['Payé', 'Encaissé'].includes(data.status);
}

/** An imported invoice whose payment nobody has confirmed yet, declared or not: it is counted nowhere until someone answers. */
export const paymentToConfirm = (data: Record<string, string>): boolean => !!data.issuedAt && data.paymentUnconfirmed === 'yes';
/** The payment day a form starts from. For a payment to confirm nobody knows it: left empty, so that an old invoice is not counted in the current period. */
export const proposedPaidAt = (data: Record<string, string>, today: string): string => data.paidAt || (paymentToConfirm(data) ? '' : today);

function creditsByInvoice(records: CollectionRecord[], counts: (data: Record<string, string>) => boolean): Map<string, number> {
  const totals = new Map<string, number>();
  for (const { kind, data } of records) {
    if (kind !== 'invoice' || !data.issuedAt || !isCredit(data) || !counts(data)) continue;
    totals.set(data.creditsInvoiceId, (totals.get(data.creditsInvoiceId) || 0) + (invoiceCents(data.amount) ?? 0));
  }
  return totals;
}
/** Money given back to the client, by id of the invoice it had paid. A credit note is « paid » the day it is refunded. */
export const refundsByInvoice = (records: CollectionRecord[]) => creditsByInvoice(records, invoicePaid);
/** The invoices entirely cancelled by credit notes: their work is billed again by another one, or not at all. */
export function cancelledInvoiceIds(records: CollectionRecord[]): Set<string> {
  const credited = creditsByInvoice(records, () => true);
  return new Set(records.filter(({ id, data }) => { const total = id && credited.get(id); return !!total && total >= (dueCents(data) ?? Infinity); }).map(record => record.id!));
}

/** `credit`: a credit note. `settled`: a sent invoice entirely paid by the credit note it deducts. */
export type CollectionState = 'credit' | 'settled' | 'fictive' | 'unsent' | 'paid' | 'unconfirmed' | 'late' | 'due';

/** State of an issued invoice on a given Paris calendar day, or null for a draft. */
export function collectionState(data: Record<string, string>, today: string): CollectionState | null {
  if (!data.issuedAt) return null;
  if (isCredit(data)) return 'credit';
  if (data.declared !== 'yes') return 'fictive';
  if (invoicePaid(data)) return 'paid';
  // Not sent yet: nothing can be claimed, so it is neither due nor late.
  if (data.unsent === 'yes') return 'unsent';
  if (data.deductsCreditId && dueCents(data) === 0) return 'settled';
  if (data.paymentUnconfirmed === 'yes') return 'unconfirmed';
  return isoDate.test(data.dueDate || '') && data.dueDate < today ? 'late' : 'due';
}

/** Whole days between an ISO due date and today (positive when late). */
export function daysLate(dueDate: string, today: string): number {
  if (!isoDate.test(dueDate) || !isoDate.test(today)) return 0;
  return Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(dueDate + 'T00:00:00Z')) / 86400000);
}

export function collectionSummary(records: CollectionRecord[], today: string) {
  const summary = { toCollect: 0, toCollectCount: 0, late: 0, lateCount: 0, unconfirmedCount: 0, unsent: 0, unsentCount: 0 };
  const superseded = supersededInvoiceIds(records);
  for (const { id, kind, data } of records) {
    if (id && superseded.has(id)) continue;
    if (kind !== 'invoice') continue;
    const state = collectionState(data, today);
    const cents = dueCents(data);
    if (paymentToConfirm(data)) summary.unconfirmedCount += 1;
    if (state === 'unsent' && cents !== null) { summary.unsent += cents; summary.unsentCount += 1; }
    if ((state !== 'due' && state !== 'late') || cents === null) continue;
    summary.toCollect += cents; summary.toCollectCount += 1;
    if (state === 'late') { summary.late += cents; summary.lateCount += 1; }
  }
  return summary;
}

export const revenuePeriods = [
  { key: 'month', label: 'Ce mois-ci' },
  { key: 'previousMonth', label: 'Mois dernier' },
  { key: 'quarter', label: 'Ce trimestre' },
  { key: 'previousQuarter', label: 'Trimestre dernier' },
  { key: 'year', label: 'Cette année' },
  { key: 'previousYear', label: 'Année dernière' },
] as const;
export type RevenuePeriod = typeof revenuePeriods[number]['key'];

const pad = (n: number) => String(n).padStart(2, '0');
const lastDay = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Inclusive ISO bounds of a calendar period containing (or preceding) today. */
export function periodBounds(period: RevenuePeriod, today: string): { from: string; to: string } {
  const year = Number(today.slice(0, 4)); const month = Number(today.slice(5, 7));
  const span = (y: number, firstMonth: number, months: number) => {
    const endMonth = firstMonth + months - 1;
    return { from: `${y}-${pad(firstMonth)}-01`, to: `${y}-${pad(endMonth)}-${pad(lastDay(y, endMonth))}` };
  };
  const quarterStart = Math.floor((month - 1) / 3) * 3 + 1;
  switch (period) {
    case 'month': return span(year, month, 1);
    case 'previousMonth': return month === 1 ? span(year - 1, 12, 1) : span(year, month - 1, 1);
    case 'quarter': return span(year, quarterStart, 3);
    case 'previousQuarter': return quarterStart === 1 ? span(year - 1, 10, 3) : span(year, quarterStart - 3, 3);
    case 'year': return span(year, 1, 12);
    case 'previousYear': return span(year - 1, 1, 12);
  }
}

/**
 * Real invoices paid between two ISO days, dated by the payment day. Money given back since lowers the payment it comes from,
 * on its own day: a refund corrects the period of the original sale (autoentrepreneur.urssaf.fr, « Déterminer mon chiffre d'affaires »).
 * Paid invoices recorded before payment dates existed fall back to their invoice date and are marked undated.
 */
export function declaredPayments(records: CollectionRecord[], from: string, to: string) {
  const payments: { day: string; cents: number; undated: boolean }[] = [];
  const superseded = supersededInvoiceIds(records);
  const refunds = refundsByInvoice(records);
  for (const { id, kind, data } of records) {
    if (id && superseded.has(id)) continue;
    if (kind !== 'invoice' || !data.issuedAt || isCredit(data) || data.declared !== 'yes' || !invoicePaid(data)) continue;
    const undated = !isoDate.test(data.paidAt || '');
    const day = undated ? data.issueDate || data.date || '' : data.paidAt;
    const due = dueCents(data);
    if (!isoDate.test(day) || day < from || day > to || due === null) continue;
    const cents = due - ((id && refunds.get(id)) || 0);
    if (cents) payments.push({ day, cents, undated });
  }
  return payments;
}

/** Revenue to declare for a period; payments without their own date are counted apart. */
export function declarableRevenue(records: CollectionRecord[], period: RevenuePeriod, today: string) {
  const { from, to } = periodBounds(period, today);
  const payments = declaredPayments(records, from, to);
  return { total: payments.reduce((sum, payment) => sum + payment.cents, 0), count: payments.length, withoutPaymentDate: payments.filter(payment => payment.undated).length, from, to };
}

/**
 * Payment date to store when the payment status changes.
 * Paid keeps a valid requested date (not in the future), else the previous date, else today; unpaid clears it.
 */
export function nextPaidAt(status: string, requested: string, previous: string, today: string): string {
  if (status !== 'Payé') return '';
  if (isoDate.test(requested) && requested <= today) return requested;
  return isoDate.test(previous) ? previous : today;
}

/**
 * What the period would bring in if every issued invoice were paid, real or not.
 * Invoices are dated by their invoice date; drafts are excluded.
 */
export function potentialRevenue(records: CollectionRecord[], period: RevenuePeriod, today: string) {
  const { from, to } = periodBounds(period, today);
  const result = { total: 0, count: 0, undeclared: 0, undeclaredCount: 0 };
  const superseded = supersededInvoiceIds(records);
  const refunds = refundsByInvoice(records);
  for (const { id, kind, data } of records) {
    if (id && superseded.has(id)) continue;
    if (kind !== 'invoice' || !data.issuedAt || isCredit(data)) continue;
    const day = data.issueDate || data.date || '';
    const due = dueCents(data);
    if (!isoDate.test(day) || day < from || day > to || due === null) continue;
    const cents = due - ((id && refunds.get(id)) || 0);
    result.total += cents; result.count += 1;
    if (data.declared !== 'yes') { result.undeclared += cents; result.undeclaredCount += 1; }
  }
  return result;
}
