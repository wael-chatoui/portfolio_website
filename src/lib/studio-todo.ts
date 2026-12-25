import { collectionState, daysLate, invoiceCents, invoicePaid, paymentToConfirm } from './studio-collection';
import { supersededInvoiceIds } from './studio-invoice-policy';
import { dueItems, type AgendaItem } from './studio-agenda';
import { sameWork } from './studio-same-work';

// What needs doing today: invoices to chase or to send, dated next actions, and payments nobody has confirmed. Pure, safe for client code.

type TodoRecord = { id: string; kind: string; data: Record<string, string>; problem?: string };
/** `twin`: an invoice already paid for the same work, to look at before sending this one or asking for its payment. */
export type TodoInvoice = { id: string; number: string; client: string; cents: number | null; days: number; twin?: string };

export type Todo = { late: TodoInvoice[]; unsent: TodoInvoice[]; dated: AgendaItem[]; unconfirmed: TodoInvoice[] };

export function todoList(records: TodoRecord[], today: string): Todo {
  const superseded = supersededInvoiceIds(records);
  const late: TodoInvoice[] = [];
  const unsent: TodoInvoice[] = [];
  const unconfirmed: TodoInvoice[] = [];
  for (const { id, kind, data } of records) {
    if (kind !== 'invoice' || superseded.has(id)) continue;
    const state = collectionState(data, today);
    const asked = paymentToConfirm(data);
    if (state !== 'late' && state !== 'unsent' && !asked) continue;
    const twin = asked ? undefined : sameWork({ id, data }, records).find(other => invoicePaid(other.data));
    const item: TodoInvoice = { id, number: data.invoiceNumber || data.name || '', client: data.client || '', cents: invoiceCents(data.amount), days: daysLate(data.dueDate, today), ...(twin ? { twin: twin.data.invoiceNumber } : {}) };
    (asked ? unconfirmed : state === 'late' ? late : unsent).push(item);
  }
  const byNumber = (a: TodoInvoice, b: TodoInvoice) => a.number.localeCompare(b.number, 'fr', { numeric: true });
  // The longest overdue first; unsent ones by number, after those to look at before sending.
  late.sort((a, b) => b.days - a.days || byNumber(a, b));
  unsent.sort((a, b) => Number(!!b.twin) - Number(!!a.twin) || byNumber(a, b));
  return { late, unsent, dated: dueItems(records, today), unconfirmed: unconfirmed.sort(byNumber) };
}

export const todoCount = (todo: Todo) => todo.late.length + todo.unsent.length + todo.dated.length + todo.unconfirmed.length;
