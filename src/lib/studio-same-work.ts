import { invoicePaid } from './studio-collection';
import { parseLines } from './studio-invoice-lines';
import { supersededInvoiceIds } from './studio-invoice-policy';
import { foldText } from './studio-search';

// Two invoices for the same work: once both are paid, the money is counted twice. A correction linked to its original is
// not concerned (the original no longer counts), nor is an invoice out of the declaration. An old import without a day of
// service cannot be recognised. Pure, safe for client code.

type Data = Record<string, string>;
type WorkRecord = { id: string; kind: string; data: Data };

const firstLine = (data: Data) => foldText((data.items && parseLines(data.items)?.[0]?.name) || data.name || '');
const sameClient = (a: Data, b: Data) => (!!a.clientId && a.clientId === b.clientId) || (!!a.client && foldText(a.client) === foldText(b.client || ''));

/** The other counted invoices that bill the same client for the same thing on the same day of service, the paid ones first. */
export function sameWork<T extends WorkRecord>(invoice: { id?: string; data: Data }, records: T[]): T[] {
  const { id, data } = invoice;
  const line = firstLine(data);
  if (!data.serviceDate || !line) return [];
  const replaced = supersededInvoiceIds(records);
  if (id && replaced.has(id)) return [];
  return records.filter(other => other.kind === 'invoice' && other.id !== id && other.id !== data.replacesInvoiceId && !!other.data.issuedAt && other.data.declared === 'yes'
    && !replaced.has(other.id) && other.data.serviceDate === data.serviceDate && sameClient(data, other.data) && firstLine(other.data) === line)
    .sort((a, b) => Number(invoicePaid(b.data)) - Number(invoicePaid(a.data)));
}
