import { collectionState, daysLate, dueCents, paymentToConfirm } from './studio-collection';
import { creditState, creditToDeduct, creditToSend } from './studio-credit';
import { supersededInvoiceIds } from './studio-invoice-policy';
import { dueItems, type AgendaItem } from './studio-agenda';
import { paidTwin } from './studio-same-work';

// What needs doing today: invoices to chase or to send, credit notes to send or to use, dated next actions, and payments nobody has confirmed.
// Pure, safe for client code.

type TodoRecord = { id: string; kind: string; data: Record<string, string>; problem?: string };
/** `twin`: an invoice already paid for the same work, to look at before sending this one or asking for its payment. `credit`: a credit note to deduct before sending. */
export type TodoInvoice = { id: string; number: string; client: string; cents: number | null; days: number; twin?: string; credit?: string };

export type Todo = { late: TodoInvoice[]; unsent: TodoInvoice[]; dated: AgendaItem[]; unconfirmed: TodoInvoice[]; credits: (TodoInvoice & { state: 'unsent' | 'open' })[] };

export function todoList(records: TodoRecord[], today: string): Todo {
  const superseded = supersededInvoiceIds(records);
  const late: TodoInvoice[] = [];
  const unsent: TodoInvoice[] = [];
  const unconfirmed: TodoInvoice[] = [];
  const credits: Todo['credits'] = [];
  for (const { id, kind, data } of records) {
    if (kind !== 'invoice' || superseded.has(id)) continue;
    const state = collectionState(data, today);
    const about = { id, number: data.invoiceNumber || data.name || '', client: data.client || '', cents: dueCents(data), days: daysLate(data.dueDate, today) };
    if (state === 'credit') {
      const credit = { id, kind, data };
      if (creditToSend(credit, records)) credits.push({ ...about, state: 'unsent' });
      else if (creditState(credit, records) === 'open') credits.push({ ...about, state: 'open' });
      continue;
    }
    const asked = paymentToConfirm(data);
    if (state !== 'late' && state !== 'unsent' && !asked) continue;
    const twin = asked ? undefined : paidTwin({ id, data }, records);
    const owed = state === 'unsent' ? creditToDeduct({ id, kind, data }, records) : undefined;
    const item: TodoInvoice = { ...about, ...(twin ? { twin: twin.data.invoiceNumber } : {}), ...(owed?.fits ? { credit: owed.credit.data.invoiceNumber } : {}) };
    (asked ? unconfirmed : state === 'late' ? late : unsent).push(item);
  }
  const byNumber = (a: TodoInvoice, b: TodoInvoice) => a.number.localeCompare(b.number, 'fr', { numeric: true });
  // The longest overdue first; unsent ones by number, after those to look at before sending.
  late.sort((a, b) => b.days - a.days || byNumber(a, b));
  const held = (item: TodoInvoice) => Number(!!item.twin || !!item.credit);
  unsent.sort((a, b) => held(b) - held(a) || byNumber(a, b));
  return { late, unsent, dated: dueItems(records, today), unconfirmed: unconfirmed.sort(byNumber), credits: credits.sort(byNumber) };
}

export const todoCount = (todo: Todo) => todo.late.length + todo.unsent.length + todo.dated.length + todo.unconfirmed.length + todo.credits.length;
