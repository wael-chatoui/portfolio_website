import { dueCents, invoicePaid } from './studio-collection';
import { creditToDeduct } from './studio-credit';
import { displayCents } from './studio-invoice-lines';
import { isCredit } from './studio-invoice-policy';
import { paidTwin } from './studio-same-work';

type Item = { id: string; kind: string; data: Record<string, string> };
const shortDate = (value: string) => value.split('-').reverse().join('/');

/**
 * What to ask before a payment or a declaration is changed, from the list or from the page of the invoice, or an empty
 * text. One question at most, about what matters the most: a figure that would go wrong, then an invoice that gets locked.
 */
export function trackingQuestion(item: Item, records: Item[], update: 'payment' | 'declaration', value: string): string {
  const { data } = item;
  const number = data.invoiceNumber || data.name;
  const unsent = data.unsent === 'yes';
  const amount = displayCents(dueCents(data));
  if (isCredit(data)) return value === 'Payé' ? `As-tu vraiment rendu ${amount} à ce client ? Ce montant sera retiré de ton chiffre d’affaires.` : `Annuler le remboursement de ${number} ? Les ${amount} comptent de nouveau.`;
  if (update === 'declaration' && value !== 'yes') return `Ne plus compter ${number} ? Seulement si elle est fictive : un paiement reçu se déclare toujours. Elle garde son numéro et ne sera plus relancée.`;
  const paying = update === 'payment' && value === 'Payé';
  if (update === 'payment' && !paying) return unsent ? sendingQuestion(item, records) : data.paidAt ? `Remettre ${number} en non payée ? Sa date d’encaissement (${shortDate(data.paidAt)}) sera effacée.` : '';
  const credit = sentAlong(item, records);
  const locked = !paying || !unsent ? '' : credit ? ` Elle et l’avoir ${credit.data.invoiceNumber} seront marqués comme envoyés et ne pourront plus être modifiés.` : ' Elle sera marquée comme envoyée et ne pourra plus être modifiée.';
  // Received money that starts to count: a new payment on a counted invoice, or a paid invoice that is counted again.
  const starts = paying ? data.declared === 'yes' && !invoicePaid(data) : invoicePaid(data);
  const twin = starts ? paidTwin(item, records) : undefined;
  if (twin) return `${twin.data.invoiceNumber} est déjà payée pour le même travail. As-tu reçu un deuxième paiement ? Valide seulement si oui : ${number} sera comptée aussi.${locked}`;
  if (paying && data.declared !== 'yes' && !invoicePaid(data)) return `${number} est hors déclaration : ce paiement ne sera pas compté. Si tu as reçu l’argent, coche aussi « À déclarer » sur sa page.${locked}`;
  return paying && unsent ? sendingQuestion(item, records) : '';
}

/** The credit note that an unsent invoice deducts, when the client has not received it either: both leave together. */
export const sentAlong = <T extends Item>({ data }: Item, records: T[]): T | undefined =>
  data.unsent === 'yes' && data.deductsCreditId ? records.find(record => record.id === data.deductsCreditId && record.data.unsent === 'yes') : undefined;

/** What to ask before an unsent invoice or credit note is marked as sent: once it is, no credit note can be deducted from it any more. */
export function sendingQuestion(item: Item, records: Item[]): string {
  const { data } = item;
  const number = data.invoiceNumber;
  if (isCredit(data)) return `Marquer ${number} comme envoyé ? Il ne pourra plus être supprimé.`;
  const twin = data.declared === 'yes' ? paidTwin(item, records) : undefined;
  const credit = sentAlong(item, records);
  const owed = creditToDeduct(item, records);
  return `${twin ? `${twin.data.invoiceNumber} est déjà payée pour le même travail. ` : ''}${credit ? `As-tu envoyé ${number} et l’avoir ${credit.data.invoiceNumber} ? Tu ne pourras plus les modifier.`
    : owed?.fits ? `${owed.credit.data.invoiceNumber} n’est pas déduit. Après, tu ne pourras plus le déduire de ${number}. Continuer quand même ?`
    : `Marquer ${number} comme envoyée ? Elle ne pourra plus être modifiée.`}`;
}
