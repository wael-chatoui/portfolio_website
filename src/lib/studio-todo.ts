import { collectionState, daysLate, invoiceCents } from './studio-collection';
import { supersededInvoiceIds } from './studio-invoice-policy';
import { dueItems, type AgendaItem } from './studio-agenda';

// What needs doing today: invoices to chase or to send, and dated next actions. Pure, safe for client code.

type TodoRecord = { id: string; kind: string; data: Record<string, string>; problem?: string };
export type TodoInvoice = { id: string; number: string; client: string; cents: number | null; days: number };

export type Todo = { late: TodoInvoice[]; unsent: TodoInvoice[]; dated: AgendaItem[] };

export function todoList(records: TodoRecord[], today: string): Todo {
  const superseded = supersededInvoiceIds(records);
  const late: TodoInvoice[] = [];
  const unsent: TodoInvoice[] = [];
  for (const { id, kind, data } of records) {
    if (kind !== 'invoice' || superseded.has(id)) continue;
    const state = collectionState(data, today);
    if (state !== 'late' && state !== 'unsent') continue;
    const item = { id, number: data.invoiceNumber || data.name || '', client: data.client || '', cents: invoiceCents(data.amount), days: daysLate(data.dueDate, today) };
    (state === 'late' ? late : unsent).push(item);
  }
  // The longest overdue first; unsent ones by number.
  late.sort((a, b) => b.days - a.days || a.number.localeCompare(b.number, 'fr', { numeric: true }));
  unsent.sort((a, b) => a.number.localeCompare(b.number, 'fr', { numeric: true }));
  return { late, unsent, dated: dueItems(records, today) };
}

export const todoCount = (todo: Todo) => todo.late.length + todo.unsent.length + todo.dated.length;
