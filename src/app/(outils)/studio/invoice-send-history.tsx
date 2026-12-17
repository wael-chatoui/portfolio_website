'use client';

import { useState } from 'react';
import { invoiceDate } from '@/lib/studio-invoice-i18n';
import { invoiceSendDates } from '@/lib/studio-invoice-policy';

type Props = {
  data: Record<string, string>;
  latestDate: string;
  disabled: boolean;
  /** False when the date is refused. The saving itself goes on in the background. */
  onSend: (date: string) => boolean;
};

export default function InvoiceSendHistory({ data, latestDate, disabled, onSend }: Props) {
  const [sendDate, setSendDate] = useState(latestDate);
  const [recordedDate, setRecordedDate] = useState('');
  const dates = invoiceSendDates(data);
  const unsent = data.unsent === 'yes';
  const valid = sendDate && sendDate <= latestDate && (!data.issueDate || sendDate >= data.issueDate);

  return <details className="studio-send-history">
    <summary>{unsent ? 'Marquer comme envoyée' : 'Historique d’envoi'}{dates.length > 0 && ` (${dates.length})`}</summary>
    {dates.length > 0 ? <ul>{[...dates].reverse().map(date => <li key={date}>
      <time dateTime={date}>{invoiceDate(date, 'fr')}</time>
    </li>)}</ul> : <p>{unsent ? 'Après l’envoi, le contenu de cette facture sera verrouillé.' : 'Aucune date d’envoi enregistrée.'}</p>}
    <div className="studio-send-controls">
      <label>Date d’envoi <input type="date" min={data.issueDate || undefined} max={latestDate} value={sendDate} onChange={event => setSendDate(event.target.value)} /></label>
      <button type="button" className="studio-secondary" disabled={disabled || !valid} onClick={() => {
        if (onSend(sendDate)) setRecordedDate(sendDate);
      }}>{unsent ? 'Confirmer l’envoi' : 'Noter cet envoi'}</button>
    </div>
    <p>{disabled ? 'Enregistre tes modifications avant de noter un envoi.' : 'Note ici un envoi que tu as déjà fait.'}</p>
    {dates.includes(recordedDate) && <p role="status">Envoi du {invoiceDate(recordedDate, 'fr')} noté.</p>}
  </details>;
}
