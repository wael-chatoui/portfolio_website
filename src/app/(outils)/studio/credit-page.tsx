'use client';

import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { dueCents, proposedPaidAt } from '@/lib/studio-collection';
import { creditState, creditTakers, creditToSend, deductedBy } from '@/lib/studio-credit';
import { creditText, invoiceDate, invoiceQuantity } from '@/lib/studio-invoice-i18n';
import { displayCents, lineTotal, linesForDraft } from '@/lib/studio-invoice-lines';
import { invoicePaymentMethod } from '@/lib/studio-registers';
import type { RecordItem } from '@/lib/studio-save-queue';
import InvoicePaymentForm, { type InvoicePayment } from './invoice-payment-form';
import InvoiceSendHistory from './invoice-send-history';
import { keepFocus } from './keep-focus';

type Props = {
  item: RecordItem;
  records: RecordItem[];
  today: string;
  backLabel: string;
  /** The last one, never sent nor used: the list offers to delete it. */
  deletable: boolean;
  /** The credit note and its PDF are being saved. */
  saving: boolean;
  pdfBusy: boolean;
  onBack: () => void;
  onOpen: (id: string) => void;
  /** What went wrong, or an empty text. */
  onDownload: () => Promise<string>;
  /** Why the date is refused, or an empty text. */
  onSend: (day: string) => string;
  onSendPdf: () => void;
  onDeduct: (invoice: RecordItem) => void;
  onRefund: (day: string, method: string) => void;
  onKeep: () => void;
};

const day = (value: string) => invoiceDate(value, 'fr');

/** A created credit note: what it cancels, and what is left to do with it. Its content never changes. */
export default function CreditPage({ item, records, today, backLabel, deletable, saving, pdfBusy, onBack, onOpen, onDownload, onSend, onSendPdf, onDeduct, onRefund, onKeep }: Props) {
  const [refund, setRefund] = useState<InvoicePayment | null>(null);
  const [problem, setProblem] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const { data } = item;
  const amount = displayCents(dueCents(data));
  const original = records.find(record => record.id === data.creditsInvoiceId);
  const received = original?.data.paidAt || data.creditsInvoiceDate;
  const user = deductedBy(item.id, records);
  const state = creditState(item, records);
  const unsent = data.unsent === 'yes';
  const toSend = creditToSend(item, records);
  const takers = creditTakers(item, records);
  const settle = () => keepFocus(() => heading.current);

  const title = item.creating ? 'Création en cours…'
    : state === 'refunded' ? `Argent rendu le ${day(data.paidAt)}`
    : user ? `Déduit de ${user.data.invoiceNumber}`
    : unsent ? takers.length ? 'À déduire avant l’envoi' : 'À envoyer au client' : `${amount} à déduire ou à rembourser`;
  const detail = item.creating ? 'Son numéro et son PDF arrivent. Tu peux déjà faire autre chose.'
    : state === 'refunded' ? [data.paymentMethod, toSend && 'pas encore envoyé au client'].filter(Boolean).join(', ')
    : user ? toSend ? 'Il n’a pas encore été envoyé à ton client.' : unsent ? `Envoie-le à ton client avec ${user.data.invoiceNumber}.` : ''
    : takers.length ? 'Déduis-le de la facture qui le concerne, puis envoie les deux.'
    : 'Le studio te proposera de le déduire sur ta prochaine facture à ce client.';

  return <section className="studio-invoice-page" aria-labelledby="studio-invoice-title">
    <header className="studio-invoice-head">
      <button type="button" className="studio-invoice-back" onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>{backLabel}</button>
      <div><div><h1 id="studio-invoice-title" tabIndex={-1}>{item.creating ? 'Nouvel avoir' : `Avoir ${data.invoiceNumber}`}</h1><p>{data.client}</p></div><strong>-{amount}</strong></div>
    </header>
    <div className="studio-invoice-layout">
      <aside className="studio-panel studio-invoice-side" aria-label="Suivi de l’avoir">
        <section>
          <h2 ref={heading} tabIndex={-1}>{title}</h2>
          {detail && <p>{detail}</p>}
          {!item.creating && <div className="studio-side-actions">
            {takers.map((invoice, index) => <button key={invoice.id} type="button" className={index ? 'studio-secondary' : 'studio-primary'} disabled={saving} onClick={() => onDeduct(invoice)}>Déduire de {invoice.data.invoiceNumber}</button>)}
            {user && <button type="button" className="studio-primary" onClick={() => onOpen(user.id)}>Ouvrir {user.data.invoiceNumber}</button>}
            <button type="button" className={takers.length || user || !unsent ? 'studio-secondary' : 'studio-primary'} disabled={pdfBusy} onClick={() => { setProblem(''); void onDownload().then(setProblem); }}>{pdfBusy ? 'Préparation du PDF…' : 'Télécharger le PDF'}</button>
          </div>}
          {problem && <p className="studio-error" role="alert">{problem}</p>}
          {!item.creating && (saving ? <p role="status">Enregistrement de l’avoir et de son PDF…</p> : item.pdfMissing && <div className="studio-side-alert">
            <p>Le PDF n’est pas dans Google Drive.</p>
            <button type="button" className="studio-secondary" onClick={onSendPdf}>Envoyer le PDF vers Google Drive</button>
          </div>)}
        </section>
        {!item.creating && (!unsent || toSend) && <section><InvoiceSendHistory data={data} latestDate={today} disabled={saving || (unsent && !!item.pdfMissing)} onSend={date => { const refused = onSend(date); settle(); return refused; }}/></section>}
        {!item.creating && !user && <section>
          {state === 'refunded' ? <>
            {received.slice(0, 7) < today.slice(0, 7) && <p>Si tu avais déjà déclaré à l’Urssaf la période du {day(received)}, corrige-la : {amount} de moins.</p>}
            <button type="button" className="studio-side-link" disabled={saving} onClick={() => { onKeep(); settle(); }}>Je n’ai rien rendu</button>
          </> : refund ? <InvoicePaymentForm label="Argent rendu le" payment={refund} onEdit={setRefund} earliest={received} today={today} disabled={saving} onConfirm={() => { onRefund(refund.day, refund.method); setRefund(null); settle(); }} onCancel={() => { setRefund(null); settle(); }}/>
            : <button type="button" className="studio-side-link" disabled={saving} onClick={() => setRefund({ day: proposedPaidAt(data, today), method: invoicePaymentMethod(data) })}>J’ai rendu l’argent</button>}
        </section>}
      </aside>
      <div className="studio-panel studio-credit-sheet">
        <p>{creditText(data, 'fr')}</p>
        {original && <button type="button" className="studio-side-link" onClick={() => onOpen(original.id)}>Ouvrir {original.data.invoiceNumber}</button>}
        <ul>{linesForDraft(data).map((line, index) => <li key={index}><span>{line.name}{line.quantity !== '1' && ` × ${invoiceQuantity(line.quantity, 'fr')}`}{line.description && <small>{line.description}</small>}</span><span>{displayCents(lineTotal(line))}</span></li>)}</ul>
        <p className="studio-credit-total"><span>Total de l’avoir</span><strong>{amount}</strong></p>
        <p>Un avoir ne se modifie pas.{deletable && ' S’il est faux, supprime-le depuis la liste et refais-le.'}</p>
      </div>
    </div>
  </section>;
}
