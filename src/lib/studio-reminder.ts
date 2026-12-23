import { daysLate, invoiceCents } from './studio-collection';
import { invoiceDate, invoiceLanguage, type InvoiceLanguage } from './studio-invoice-i18n';
import { displayCents } from './studio-invoice-lines';
import { validInvoiceDate } from './studio-invoice-policy';
import { formatIban } from './studio-iban';

// Payment reminders for late invoices. Pure, safe for client code.

/** The days a reminder was noted, oldest first. Unreadable or invalid history gives nothing. */
export function reminderDates(data: Record<string, string>): string[] {
  let days: unknown;
  try { days = JSON.parse(data.reminderHistory || '[]'); } catch { return []; }
  return Array.isArray(days) ? [...new Set(days.filter((day): day is string => typeof day === 'string' && validInvoiceDate(day)))].sort() : [];
}

/** The stored history with one more day. */
export function withReminder(data: Record<string, string>, day: string): string {
  return JSON.stringify([...new Set([...reminderDates(data), day])].sort());
}

export const lastReminder = (data: Record<string, string>): string => reminderDates(data).at(-1) || '';

const days = (count: number, language: InvoiceLanguage) => language === 'en' ? `${count} ${count === 1 ? 'day' : 'days'}` : `${count} ${count > 1 ? 'jours' : 'jour'}`;

export type ReminderMessage = { language: InvoiceLanguage; subject: string; body: string };

/** The message to send to the client of a late invoice, in the language of the invoice. */
export function reminderMessage(data: Record<string, string>, today: string): ReminderMessage {
  const language = invoiceLanguage(data.language);
  const number = data.invoiceNumber || data.name || '';
  const cents = invoiceCents(data.amount);
  const amount = cents === null ? '' : displayCents(cents, language);
  const issued = invoiceDate(data.issueDate, language);
  const due = invoiceDate(data.dueDate, language);
  const late = days(Math.max(daysLate(data.dueDate, today), 0), language);
  const iban = formatIban(data.iban);
  const seller = (data.seller || '').trim();
  const lines = language === 'en' ? [
    'Hello,', '',
    `Our records show that invoice ${number} of ${issued}${amount ? `, for ${amount},` : ''} has not been paid yet. It was due on ${due}, so it is ${late} late.`, '',
    iban ? `You can pay by bank transfer to this IBAN: ${iban}` : '',
    'If you have already paid, please ignore this message and let me know the payment date.', '',
    'Kind regards,', seller,
  ] : [
    'Bonjour,', '',
    `Sauf erreur de ma part, la facture ${number} du ${issued}${amount ? `, d’un montant de ${amount},` : ''} n’a pas encore été réglée. Son échéance était le ${due}, soit ${late} de retard.`, '',
    iban ? `Vous pouvez la régler par virement sur cet IBAN : ${iban}` : '',
    'Si le paiement a déjà été fait, merci de ne pas tenir compte de ce message et de m’indiquer la date du virement.', '',
    'Cordialement,', seller,
  ];
  const body = lines.filter((line, index) => line || (index > 0 && lines[index - 1] && lines.slice(index).some(Boolean))).join('\n').trimEnd();
  return { language, subject: language === 'en' ? `Invoice ${number}: payment reminder` : `Facture ${number} : rappel de paiement`, body };
}

/** A mailto: link, or null when the client has no usable e-mail address. */
export function reminderMailto(email: string | undefined, message: ReminderMessage): string | null {
  const address = (email || '').trim();
  if (!/^[^\s@,;?&]+@[^\s@,;?&]+$/.test(address)) return null;
  return `mailto:${encodeURIComponent(address).replace(/%40/g, '@')}?subject=${encodeURIComponent(message.subject)}&body=${encodeURIComponent(message.body)}`;
}
