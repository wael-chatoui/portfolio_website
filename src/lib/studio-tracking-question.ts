import { invoicePaid } from './studio-collection';
import { sameWork } from './studio-same-work';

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
  if (update === 'declaration' && value !== 'yes') return `Ne plus compter ${number} ? Seulement si elle est fictive : un paiement reçu se déclare toujours. Elle garde son numéro et ne sera plus relancée.`;
  const paying = update === 'payment' && value === 'Payé';
  if (update === 'payment' && !paying && data.paidAt) return `Remettre ${number} en non payée ? Sa date d’encaissement (${shortDate(data.paidAt)}) sera effacée.`;
  const locked = paying && unsent ? ' Elle sera marquée comme envoyée et ne pourra plus être modifiée.' : '';
  // Received money that starts to count: a new payment on a counted invoice, or a paid invoice that is counted again.
  const starts = paying ? data.declared === 'yes' && !invoicePaid(data) : update === 'declaration' && invoicePaid(data);
  const twin = starts ? sameWork(item, records).find(other => invoicePaid(other.data)) : undefined;
  if (twin) return `${twin.data.invoiceNumber} est déjà payée pour le même travail. As-tu reçu un deuxième paiement ? Valide seulement si oui : ${number} sera comptée aussi.${locked}`;
  if (paying && data.declared !== 'yes' && !invoicePaid(data)) return `${number} est hors déclaration : ce paiement ne sera pas compté. Si tu as reçu l’argent, coche aussi « À déclarer » sur sa page.${locked}`;
  return update === 'payment' && unsent ? `Marquer ${number} comme envoyée ? Elle ne pourra plus être modifiée.` : '';
}
