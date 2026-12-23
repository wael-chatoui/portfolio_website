import { validInvoiceDate } from './studio-invoice-policy';

// Dated next actions of projects and contacts. Pure functions, safe for client code.

export type AgendaRecord = { id: string; kind: string; data: Record<string, string>; problem?: string };
export type AgendaItem = { id: string; kind: 'project' | 'contact'; name: string; next: string; date: string };

/** Statuses that close a project or a contact: their date no longer asks for anything. */
const closed = new Set(['Terminé', 'Sans suite']);
export const agendaDays = 7;

/** ISO date plus a number of days, computed in UTC so no daylight saving shift can move it. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date + 'T12:00:00Z') + days * 86400000).toISOString().slice(0, 10);
}

/** True when the date is today or already past. */
export function isDue(date: string | undefined, today: string): boolean {
  return !!date && validInvoiceDate(date) && date <= today;
}

/** Projects and contacts to act on within `agendaDays` days (late ones included), oldest date first. */
export function dueItems(records: AgendaRecord[], today: string, days = agendaDays): AgendaItem[] {
  const limit = addDays(today, days);
  const items: AgendaItem[] = [];
  for (const record of records) {
    if ((record.kind !== 'project' && record.kind !== 'contact') || record.problem) continue;
    const { nextDate, status, name, next } = record.data;
    if (!validInvoiceDate(nextDate) || nextDate > limit || closed.has(status)) continue;
    items.push({ id: record.id, kind: record.kind, name: name || '', next: next || '', date: nextDate });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, 'fr'));
}
