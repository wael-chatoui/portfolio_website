'use client';

import { useState } from 'react';
import { invoiceDate } from '@/lib/studio-invoice-i18n';
import { invoiceSendDates, isCredit } from '@/lib/studio-invoice-policy';

type Props = {
  data: Record<string, string>;
  latestDate: string;
  disabled: boolean;
  /** Why the date is refused, or an empty text. The saving itself goes on in the background. */
  onSend: (date: string) => string;
};

/** The sendings of an invoice. Not sent yet, the first one is asked in plain sight: until then nothing can be claimed. */
export default function InvoiceSendHistory({ data, latestDate, disabled, onSend }: Props) {
  const [sendDate, setSendDate] = useState(latestDate);
  const [recordedDate, setRecordedDate] = useState('');
  const [problem, setProblem] = useState('');
  const dates = invoiceSendDates(data);
  const unsent = data.unsent === 'yes';
  const credit = isCredit(data); const sent = credit ? 'Envoyé' : 'Envoyée';
  const valid = sendDate && sendDate <= latestDate && (!data.issueDate || sendDate >= data.issueDate);
  const last = dates.at(-1);

  const controls = <>
    <div className="studio-send-controls">
      <label>Date d’envoi <input type="date" min={data.issueDate || undefined} max={latestDate} value={sendDate} onChange={event => setSendDate(event.target.value)} /></label>
      <button type="button" className="studio-secondary" disabled={disabled || !valid} onClick={() => {
        const refused = onSend(sendDate);
        setProblem(refused);
        if (!refused) setRecordedDate(sendDate);
      }}>{unsent ? `Marquer comme ${sent.toLowerCase()}` : 'Noter cet envoi'}</button>
    </div>
    {problem && <p className="studio-error" role="alert">{problem}</p>}
  </>;

  if (unsent) return <div className="studio-send-history">
    <p>Une fois le PDF envoyé, note-le ici. {credit ? 'L’avoir ne pourra plus être supprimé.' : 'Le contenu de la facture ne changera plus.'}</p>
    {controls}
  </div>;
  return <details className="studio-send-history">
    <summary>{!last ? 'Date d’envoi non notée' : dates.length > 1 ? `${sent} ${dates.length} fois, la dernière le ${invoiceDate(last, 'fr')}` : `${sent} le ${invoiceDate(last, 'fr')}`}</summary>
    {dates.length > 1 && <ul>{[...dates].reverse().map(date => <li key={date}><time dateTime={date}>{invoiceDate(date, 'fr')}</time></li>)}</ul>}
    <p>Note ici un envoi que tu as déjà fait.</p>
    {controls}
    {dates.includes(recordedDate) && <p role="status">Envoi du {invoiceDate(recordedDate, 'fr')} noté.</p>}
  </details>;
}
