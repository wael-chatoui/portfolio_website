import { dueCents, invoicePaid, refundsByInvoice } from './studio-collection';
import { isCredit, supersededInvoiceIds } from './studio-invoice-policy';
type RevenueRecord = { id?: string; kind: string; data: Record<string, string> };

/** Everything received and kept, all periods together. */
export function revenueTotals(records: RevenueRecord[]) {
  let income = 0; let declared = 0;
  const superseded = supersededInvoiceIds(records);
  const refunds = refundsByInvoice(records);
  for (const { id, kind, data } of records) {
    if (id && superseded.has(id)) continue;
    const due = kind === 'invoice' && !isCredit(data) && invoicePaid(data) ? dueCents(data) : null;
    if (due === null) continue;
    const cents = due - ((id && refunds.get(id)) || 0);
    income += cents;
    if (data.declared === 'yes') declared += cents;
  }
  return { income, declared };
}
