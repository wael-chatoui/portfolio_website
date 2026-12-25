'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { invoiceDate } from '@/lib/studio-invoice-i18n';
import { reminderDates, reminderMailto, reminderMessage } from '@/lib/studio-reminder';

type Props = {
  data: Record<string, string>;
  today: string;
  /** Short name of the invoice, for the screen reader. */
  label: string;
  /** Saves today's date in the background. */
  onNote: (date: string) => void;
  /** On the page of the invoice, chasing is the first thing to do. */
  primary?: boolean;
  disabled?: boolean;
};

/** A « Relancer » button and the dialog with the message to send to the client of a late invoice. */
export default function InvoiceReminder({ data, today, label, onNote, primary = false, disabled = false }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const titleId = useId();
  const message = reminderMessage(data, today);
  const mailto = reminderMailto(data.clientEmail, message);
  const noted = reminderDates(data).includes(today);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
  }, [open]);

  function close() {
    dialog.current?.close();
    setOpen(false);
    setCopied(false);
    setCopyFailed(false);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message.body);
      setCopied(true); setCopyFailed(false);
    } catch { setCopied(false); setCopyFailed(true); }
  }

  return <>
    <button type="button" className={primary ? 'studio-primary' : 'studio-secondary'} disabled={disabled} aria-label={`Relancer ${label}`} onClick={() => setOpen(true)}>Relancer</button>
    {open && createPortal(
      // Keys pressed here stay here: through this portal they would reach the page of the invoice, which listens to Escape.
      <dialog ref={dialog} className="studio-reminder" aria-labelledby={titleId} onClose={() => setOpen(false)} onKeyDown={event => event.stopPropagation()}>
        <h2 id={titleId}>Relancer {label}</h2>
        <p>Message en {message.language === 'en' ? 'anglais' : 'français'}, dans la langue de la facture.</p>
        <label><span className="sr-only">Message de relance</span><textarea readOnly rows={12} value={message.body} onFocus={event => event.currentTarget.select()} /></label>
        <div className="studio-reminder-actions">
          <button type="button" className="studio-primary" onClick={() => void copy()}>Copier le message</button>
          {mailto && <a className="studio-secondary" href={mailto}>Ouvrir dans ma messagerie</a>}
          <button type="button" className="studio-secondary" aria-disabled={noted} onClick={() => { if (!noted) onNote(today); }}>Noter la relance</button>
          <button type="button" className="studio-secondary" onClick={close}>Fermer</button>
        </div>
        <p role="status">{[copied ? 'Copié.' : copyFailed ? 'Copie impossible : sélectionne le texte et copie-le à la main.' : '', noted ? `Relance du ${invoiceDate(today, 'fr')} notée.` : ''].filter(Boolean).join(' ')}</p>
      </dialog>, document.body)}
  </>;
}
