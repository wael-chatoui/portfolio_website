import { parseLines } from './studio-invoice-lines';

/** Search in the studio lists: ignores case and accents, and also finds amounts and dates as they are displayed. */

const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/;
const amountKeys = ['amount', 'amountBeforeTax', 'vat'];

/** Lower case, no accents, single spaces (a no-break space typed or copied from a price counts as a space). */
export function foldText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').replace(/\s+/g, ' ').trim();
}

/** The displayed forms of an amount without spaces: « 1350 » and « 1350,00 » (dot and comma both). */
function amountForms(value: string): string[] {
  const match = value.match(/^(\d{1,9})(?:[.,](\d{1,2}))?$/);
  if (!match) return [];
  const decimals = (match[2] || '').padEnd(2, '0');
  return [match[1], `${match[1]},${decimals}`, `${match[1]}.${decimals}`];
}

export function matchesSearch(data: Record<string, string>, query: string): boolean {
  const needle = foldText(query);
  if (!needle) return true;
  const compact = needle.replace(/ /g, '');
  return Object.entries(data).some(([key, value]) => {
    const date = value.match(isoDate);
    if (date) return `${date[3]}/${date[2]}/${date[1]}`.includes(compact) || value.includes(compact);
    if (amountKeys.includes(key) && amountForms(value).some(form => form.includes(compact))) return true;
    return foldText(value).includes(needle);
  });
}

/** What an invoice shows: hidden fields (the seller, the terms, the ids, the « yes » marks) would match every search. */
const invoiceFields = ['invoiceNumber', 'client', 'name', 'amount', 'issueDate', 'date', 'serviceDate', 'dueDate', 'paidAt', 'sentAt', 'purchaseOrder', 'replacesInvoiceNumber', 'creditsInvoiceNumber', 'deductsCreditNumber', 'notes'];
export function invoiceSearchFields(data: Record<string, string>): Record<string, string> {
  const lines = (data.items && parseLines(data.items)) || [];
  return { ...Object.fromEntries(invoiceFields.map(key => [key, data[key] || ''])), lines: lines.map(line => `${line.name} ${line.description}`).join(' ') };
}
