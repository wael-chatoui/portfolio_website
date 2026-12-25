'use client';

import { useRef, useState } from 'react';
import { daysLate, proposedPaidAt } from '@/lib/studio-collection';
import { invoiceDate } from '@/lib/studio-invoice-i18n';
import { invoiceStage } from '@/lib/studio-invoice-page';
import { invoiceRectificationProblem } from '@/lib/studio-invoice-policy';
import { plural } from '@/lib/studio-plural';
import { invoicePaymentMethod } from '@/lib/studio-registers';
import { lastReminder } from '@/lib/studio-reminder';
import type { RecordItem } from '@/lib/studio-save-queue';
import InvoicePaymentForm, { type InvoicePayment } from './invoice-payment-form';
import InvoiceReminder from './invoice-reminder';
import InvoiceSendHistory from './invoice-send-history';
import { keepFocus } from './keep-focus';

export type InvoiceTrackingProps = {
  item: RecordItem;
  today: string;
  /** Short name of the invoice, for the screen reader. */
  label: string;
  successor?: RecordItem;
  predecessor?: RecordItem;
  /** Another counted invoice for the same work. */
  twin?: { id: string; number: string; paid: boolean };
  /** The last invoice, never sent: the list offers to delete it. */
  deletable?: boolean;
  /** The invoice and its PDF are being saved: sending or paying waits, in case Google Drive refuses the change. */
  sendingPdf: boolean;
  pdfBusy: boolean;
  // Everything below is saved at once, in the background: none of it waits for the form.
  onPay: (day: string, method: string) => void;
  onUnpaid: () => void;
  onDeclare: (declared: boolean) => void;
  /** Why the date is refused, or an empty text. */
  onSend: (day: string) => string;
  onNote: (day: string) => void;
  onSendPdf: () => void;
  /** What went wrong, or an empty text. */
  onDownload: () => Promise<string>;
  onOpen: (id: string) => void;
  onCorrect: () => void;
};
type Props = InvoiceTrackingProps & {
  /** The form holds changes: sending or paying now would lock the invoice without them. */
  held: boolean;
  onPreview?: () => void;
};

const day = (value: string) => invoiceDate(value, 'fr');
function dueText(dueDate: string, today: string): string {
  if (!dueDate) return 'Pas de date d’échéance.';
  const left = -daysLate(dueDate, today);
  return left === 0 ? 'Échéance aujourd’hui.' : left === 1 ? `Échéance demain, le ${day(dueDate)}.` : left > 1 ? `Échéance le ${day(dueDate)}, dans ${plural(left, 'jour')}.` : `Échéance le ${day(dueDate)}.`;
}

/** Where an issued invoice stands and what is left to do, beside the document. */
export default function InvoiceTracking({ item, today, label, successor, predecessor, twin, deletable, sendingPdf, pdfBusy, held, onPay, onUnpaid, onDeclare, onSend, onNote, onSendPdf, onDownload, onOpen, onCorrect, onPreview }: Props) {
  const [payment, setPayment] = useState<InvoicePayment | null>(null);
  const [problem, setProblem] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const { data } = item;
  const waiting = held || sendingPdf;
  const stage = invoiceStage(data, today);
  const declared = data.declared === 'yes';
  const settled = stage === 'paid' || !!data.paidAt;
  /** It may bill again a work that is already paid: only the owner knows whether it is a duplicate, a correction or the rest of a price. */
  const paidTwice = stage === 'unsent' && !!twin?.paid;
  const rectification = stage === 'unsent' || successor ? null : invoiceRectificationProblem(data);
  const reminder = lastReminder(data);

  const title = successor ? `Remplacée par ${successor.data.invoiceNumber}`
    : stage === 'unsent' ? paidTwice ? 'À vérifier avant l’envoi' : 'À envoyer au client'
    : stage === 'due' ? 'À encaisser'
    : stage === 'late' ? `${declared ? 'En retard' : 'Échéance dépassée'} de ${plural(daysLate(data.dueDate, today), 'jour')}`
    : stage === 'paid' ? data.paidAt ? `Payée le ${day(data.paidAt)}` : 'Payée'
    : 'Paiement à confirmer';
  const detail = successor ? `Elle n’est plus comptée ni relancée.${successor.data.unsent === 'yes' ? ' La rectificative n’est pas encore envoyée.' : ''}`
    : stage === 'unsent' ? 'Tu peux encore la modifier.'
    : stage === 'paid' ? data.paidAt ? data.paymentMethod : `Date d’encaissement absente${declared ? ' : la date de facture compte pour l’Urssaf' : ''}.`
    : stage === 'unconfirmed' ? 'Elle n’est pas comptée tant que tu n’as pas répondu.'
    : `${dueText(data.dueDate, today)}${reminder ? ` Relancée le ${day(reminder)}.` : ''}`;

  const settle = () => keepFocus(() => heading.current);
  const askPayment = () => setPayment({ day: proposedPaidAt(data, today), method: invoicePaymentMethod(data) });
  function closePayment(action?: () => void) {
    action?.();
    setPayment(null);
    settle();
  }
  const payButton = (primary: boolean) => <button type="button" className={primary ? 'studio-primary' : 'studio-secondary'} disabled={waiting} onClick={askPayment}>Marquer comme payée</button>;
  const downloadButton = (primary: boolean) => <button type="button" className={primary ? 'studio-primary' : 'studio-secondary'} disabled={held || pdfBusy}
    onClick={() => { setProblem(''); void onDownload().then(setProblem); }}>{pdfBusy ? 'Préparation du PDF…' : 'Télécharger le PDF'}</button>;
  const canRemind = stage === 'late' && declared;

  return <aside className="studio-panel studio-invoice-side" aria-label="Suivi de la facture">
    <section>
      <h2 ref={heading} tabIndex={-1} data-alert={!successor && (canRemind || paidTwice) ? '' : undefined}>{title}</h2>
      {detail && <p>{detail}</p>}
      {twin && <div className="studio-side-alert">
        <p>{paidTwice ? `${twin.number} est déjà payée pour le même travail. Si c’est un double, ${deletable ? 'supprime celle-ci depuis la liste' : 'n’envoie pas celle-ci'}. Si ${twin.number} est fausse, il faut un avoir : une facture payée ne se remplace pas. Sinon, tu peux l’envoyer.` : `Même travail que ${twin.number} (${twin.paid ? 'payée' : 'non payée'}). Vérifie qu’il n’est pas facturé deux fois.`}</p>
        <button type="button" className="studio-side-link" onClick={() => onOpen(twin.id)}>Ouvrir {twin.number}</button>
      </div>}
      {held && <p className="studio-side-held">Enregistre ou annule tes modifications pour reprendre le suivi.</p>}
      {payment ? <InvoicePaymentForm payment={payment} onEdit={setPayment} today={today} disabled={waiting}
        onConfirm={() => closePayment(() => onPay(payment.day, payment.method))} onCancel={() => closePayment()}>
        {stage === 'paid' && <button type="button" className="studio-side-link" disabled={waiting} onClick={() => closePayment(onUnpaid)}>Remettre en non payée</button>}
      </InvoicePaymentForm> : <div className="studio-side-actions">
        {successor ? <><button type="button" className="studio-primary" onClick={() => onOpen(successor.id)}>Ouvrir la rectificative</button>{downloadButton(false)}</>
          : stage === 'unsent' ? <>{downloadButton(!paidTwice)}{onPreview && <button type="button" className="studio-secondary" data-preview-button="" onClick={onPreview}>Aperçu</button>}</>
          : stage === 'paid' ? <>{downloadButton(false)}<button type="button" className="studio-secondary" disabled={waiting} onClick={askPayment}>Modifier le paiement</button></>
          : stage === 'unconfirmed' ? <>{payButton(true)}<button type="button" className="studio-secondary" disabled={waiting} onClick={() => closePayment(onUnpaid)}>Pas encore payée</button>{downloadButton(false)}</>
          : <>{canRemind && <InvoiceReminder primary disabled={held} data={data} today={today} label={label} onNote={onNote}/>}{payButton(!canRemind)}{downloadButton(false)}</>}
      </div>}
      {problem && <p className="studio-error" role="alert">{problem}</p>}
      {sendingPdf ? <p role="status">Enregistrement de la facture et de son PDF…</p> : item.pdfMissing && !successor && <div className="studio-side-alert">
        <p>Le PDF n’est pas dans Google Drive.</p>
        <button type="button" className="studio-secondary" disabled={held} onClick={onSendPdf}>Envoyer le PDF vers Google Drive</button>
      </div>}
    </section>
    <section>
      <InvoiceSendHistory data={data} latestDate={successor ? successor.data.issueDate : today} disabled={waiting || (stage === 'unsent' && !!item.pdfMissing)} onSend={date => { const refused = onSend(date); settle(); return refused; }}/>
      {stage === 'unsent' && !payment && <button type="button" className="studio-side-link" disabled={waiting} onClick={askPayment}>Déjà payée ? La marquer comme payée</button>}
    </section>
    {!successor && <section>
      <label className="studio-declaration"><input type="checkbox" checked={declared} disabled={held} onChange={event => onDeclare(event.target.checked)}/><span>À déclarer</span></label>
      <p>{!declared ? stage === 'paid' ? 'Payée, mais hors déclaration : elle n’est pas comptée. Si tu as reçu l’argent, coche « À déclarer ».' : stage === 'unconfirmed' ? 'Hors déclaration. Dis si elle a été payée.' : 'Hors déclaration : ni relancée, ni comptée.' : stage === 'paid' ? 'Comptée dans le chiffre d’affaires à déclarer.' : 'Comptée dans le chiffre d’affaires à déclarer dès qu’elle sera payée.'}</p>
    </section>}
    {predecessor && <section><button type="button" className="studio-side-link" onClick={() => onOpen(predecessor.id)}>Ouvrir la facture d’origine {predecessor.data.invoiceNumber}</button></section>}
    {stage !== 'unsent' && !successor && <section><details>
      <summary>Une erreur sur cette facture ?</summary>
      {rectification ? <p>{settled ? 'La facture a été réglée. Pour la corriger, il faut établir un avoir.' : rectification}</p> : <>
        <p>Le studio garde l’original et crée une rectificative avec un nouveau numéro.</p>
        <button type="button" className="studio-secondary" disabled={held} onClick={onCorrect}>Créer une rectificative</button>
      </>}
    </details></section>}
  </aside>;
}
