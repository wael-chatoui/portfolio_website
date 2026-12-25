import { collectionState, dueCents, type CollectionState } from '@/lib/studio-collection';

type Item = { id: string; data: Record<string, string> };

const stateLabels: Record<CollectionState, string> = {
  credit: 'Avoir', settled: 'Soldée', fictive: 'Hors déclaration', unsent: 'Non envoyée', paid: 'Payée', unconfirmed: 'Paiement à confirmer', late: 'En retard', due: 'À encaisser',
};
const shortDate = (value: string) => value.split('-').reverse().join('/');
const money = (cents: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100);

/** Invoices of a contact, with a shortcut to a new invoice for this client. */
export default function ContactInvoices({ invoices, today, disabled, onNew }: { invoices: Item[]; today: string; disabled: boolean; onNew: () => void }) {
  return <section className="studio-contact-invoices wide" aria-labelledby="studio-contact-invoices-title">
    <h3 id="studio-contact-invoices-title">Factures de ce client</h3>
    {invoices.length ? <ul>{invoices.map(({ id, data }) => {
      const day = data.issueDate || data.date || '';
      const state = collectionState(data, today);
      const cents = dueCents(data);
      return <li key={id}>
        <strong>{data.invoiceNumber || 'Brouillon'}</strong>
        <span>{day ? <time dateTime={day}>{shortDate(day)}</time> : 'Sans date'}</span>
        <span className="studio-row-amount">{cents === null ? '' : money(state === 'credit' ? -cents : cents)}</span>
        <span>{state ? stateLabels[state] : 'Brouillon'}</span>
      </li>;
    })}</ul> : <p>Aucune facture pour ce client.</p>}
    <button type="button" className="studio-secondary" aria-disabled={disabled} aria-describedby={disabled ? 'studio-contact-invoices-hint' : undefined} onClick={() => { if (!disabled) onNew(); }}>Nouvelle facture pour ce client</button>
    {disabled && <p id="studio-contact-invoices-hint" className="studio-contact-invoices-hint">Enregistre le contact avant de créer une facture.</p>}
  </section>;
}
