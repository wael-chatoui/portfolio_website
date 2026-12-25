import { declaredPayments, dueCents, invoiceCents, invoicePaid } from './studio-collection';
import { parseLines } from './studio-invoice-lines';
import { isCredit, supersededInvoiceIds } from './studio-invoice-policy';

// Legal registers of a micro-entrepreneur as CSV for French Excel: livre des recettes and registre des achats.

type RegisterRecord = { id?: string; kind: string; data: Record<string, string> };

export const invoicePaymentMethods = ['Virement', 'Carte', 'Chèque', 'Espèces', 'Autre'];
/** Payment method preselected in the forms; the registers only state what was recorded. */
export const invoicePaymentMethod = (data: Record<string, string>) => data.paymentMethod || 'Virement';

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const frDate = (day: string) => day.split('-').reverse().join('/');
const euros = (cents: number) => `${cents < 0 ? '-' : ''}${Math.floor(Math.abs(cents) / 100)},${String(Math.abs(cents) % 100).padStart(2, '0')}`;

/** One CSV value: quoted when it holds a separator, quote or line break; a leading formula character is neutralised, except the sign of an amount. */
export function csvValue(value: string): string {
  const text = /^[=+\-@\t\r]/.test(value) && !/^-\d+,\d{2}$/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows to a file body: semicolons, CRLF, UTF-8 byte order mark so Excel reads the accents. */
export function csvFile(rows: string[][]): string {
  return `\uFEFF${rows.map(row => row.map(csvValue).join(';')).join('\r\n')}\r\n`;
}

/** Years (newest first) with a paid invoice or a paid expense, plus the given current year. */
export function registerYears(records: RegisterRecord[], currentYear: number): number[] {
  const years = new Set([currentYear]);
  for (const { kind, data } of records) {
    const day = kind === 'invoice' ? data.paidAt || data.issueDate || data.date : kind === 'expense' ? data.date : '';
    if (isoDate.test(day || '')) years.add(Number(day.slice(0, 4)));
  }
  return [...years].sort((a, b) => b - a);
}

/**
 * Livre des recettes: paid, declared, non-superseded invoices of the year by payment date (invoice date when it is missing, flagged).
 * An entry is never changed afterwards: money given back is a line of its own, on its day, even when it lowers the revenue of another period.
 */
export function revenueRegister(records: RegisterRecord[], year: number): { filename: string; csv: string; count: number; undated: number } {
  const superseded = supersededInvoiceIds(records);
  const bounds = [`${year}-01-01`, `${year}-12-31`] as const;
  const rows = records.flatMap(({ id, kind, data }) => {
    if (kind !== 'invoice' || (id && superseded.has(id))) return [];
    if (isCredit(data)) {
      if (!invoicePaid(data) || data.paidAt < bounds[0] || data.paidAt > bounds[1]) return [];
      const received = records.find(record => record.id === data.creditsInvoiceId)?.data.paidAt;
      const cents = -(invoiceCents(data.amount) ?? 0);
      return [{ day: data.paidAt, cents, undated: false, row: [frDate(data.paidAt), data.invoiceNumber || '', data.client || '', `Remboursement ${data.invoiceNumber}, facture ${data.creditsInvoiceNumber}${received ? ` encaissée le ${frDate(received)}` : ''}`, euros(cents), data.paymentMethod || '', ''] }];
    }
    if (!declaredPayments([{ kind, data }], ...bounds).length) return [];
    const undated = !isoDate.test(data.paidAt || '');
    const day = undated ? data.issueDate || data.date : data.paidAt;
    const cents = dueCents(data) ?? 0;
    const nature = (data.items && parseLines(data.items)?.[0]?.name) || data.name || '';
    return [{ day, cents, undated, row: [frDate(day), data.invoiceNumber || '', data.client || '', nature, euros(cents), data.paymentMethod || '', undated ? 'Oui' : ''] }];
  }).sort((a, b) => a.day.localeCompare(b.day) || a.row[1].localeCompare(b.row[1]));
  const total = rows.reduce((sum, item) => sum + item.cents, 0);
  const csv = csvFile([
    ['Date d’encaissement', 'N° de facture', 'Client', 'Nature', 'Montant', 'Mode de paiement', 'Date d’encaissement absente'],
    ...rows.map(item => item.row),
    ['Total', '', '', '', euros(total), '', ''],
  ]);
  return { filename: `Livre des recettes ${year}.csv`, csv, count: rows.length, undated: rows.filter(item => item.undated).length };
}

/** Registre des achats: expenses of the year with the status Payé, by date. */
export function purchaseRegister(records: RegisterRecord[], year: number): { filename: string; csv: string; count: number } {
  const rows = records
    .filter(({ kind, data }) => kind === 'expense' && data.status === 'Payé' && isoDate.test(data.date || '') && data.date.startsWith(`${year}-`))
    .map(({ data }) => ({ day: data.date, cents: invoiceCents((data.amount || '').trim()) ?? 0, row: [frDate(data.date), data.name || '', data.category || '', '', data.paymentMode || '', data.receipt || ''] }))
    .sort((a, b) => a.day.localeCompare(b.day) || a.row[1].localeCompare(b.row[1]));
  rows.forEach(item => { item.row[3] = euros(item.cents); });
  const total = rows.reduce((sum, item) => sum + item.cents, 0);
  const csv = csvFile([
    ['Date', 'Libellé', 'Catégorie', 'Montant', 'Mode de paiement', 'Justificatif'],
    ...rows.map(item => item.row),
    ['Total', '', '', euros(total), '', ''],
  ]);
  return { filename: `Registre des achats ${year}.csv`, csv, count: rows.length };
}
