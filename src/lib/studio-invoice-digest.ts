import { createHash } from 'node:crypto';
import { parseLines } from './studio-invoice-lines';
import { modifiedAfterSendProblem } from './studio-invoice-policy';

export { modifiedAfterSendProblem };

// Server only (node:crypto). Fingerprint of what an invoice says to its client, taken when it is marked as sent.
// Status, notes, payment dates and the project link are not part of it, so they stay editable.

export const digestFields = ['invoiceNumber', 'issueDate', 'serviceDate', 'dueDate', 'seller', 'sellerAddress', 'sellerSiret', 'client', 'clientAddress', 'clientSiret', 'items', 'amount', 'amountBeforeTax', 'vat', 'taxRegime', 'replacesInvoiceNumber'] as const;

/** Said by a credit note, or by an invoice that deducts one. They count only when filled: the seals made before they existed stay true. */
const creditDigestFields = ['creditsInvoiceNumber', 'creditsInvoiceDate', 'deductsCreditNumber', 'deductsCreditDate', 'deductedAmount'];

/** sha256 (hex) of the canonical JSON of the fields above, in this fixed order. */
export function invoiceDigest(data: Record<string, string>): string {
  const canonical = [...digestFields, ...creditDigestFields.filter(field => data[field]?.trim())].map(field => {
    const value = (data[field] || '').trim();
    if (field !== 'items') return [field, value];
    const lines = value ? parseLines(value) : null;
    return [field, lines ? lines.map(({ name, description, quantity, unitPrice }) => ({ name, description, quantity, unitPrice })) : value];
  });
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

/** The data to store when the invoice is marked as sent (or imported as an already sent original). */
export function withIssuedDigest(data: Record<string, string>): Record<string, string> {
  return { ...data, issuedDigest: invoiceDigest(data) };
}

/** A sent invoice whose fingerprint no longer matches was edited after sending. Invoices without a fingerprint are accepted. */
export function digestProblem(data: Record<string, string>): string | null {
  if (!data.issuedDigest || !data.issuedAt || data.unsent === 'yes') return null;
  return invoiceDigest(data) === data.issuedDigest ? null : modifiedAfterSendProblem;
}
