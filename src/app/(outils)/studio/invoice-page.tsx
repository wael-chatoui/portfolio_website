'use client';

import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { invoiceLanguage } from '@/lib/studio-invoice-i18n';
import { contentLocked } from '@/lib/studio-invoice-form';
import { displayCents, linesForDraft, linesTotal, type InvoiceLine } from '@/lib/studio-invoice-lines';
import { invoiceCents } from '@/lib/studio-collection';
import type { InvoiceView } from '@/lib/studio-invoice-page';
import type { InvoiceFieldError } from '@/lib/studio-invoice-policy';
import type { SaveFailure } from '@/lib/studio-save-queue';
import InvoiceEditor from './invoice-editor';
import InvoicePreview from './invoice-preview';
import InvoiceRevisionHistory from './invoice-revision-history';
import InvoiceTracking, { type InvoiceTrackingProps } from './invoice-tracking';
import { keepFocus } from './keep-focus';

type Data = Record<string, string>;
type Props = {
  view: InvoiceView;
  /** The section the page was opened from: its first button goes back there. */
  backLabel: string;
  /** Absent until the invoice is created. */
  tracking?: InvoiceTrackingProps;
  revisions: { original: Data; corrected: Data }[];
  /** What the form needs besides the invoice. */
  editor: Pick<ComponentProps<typeof InvoiceEditor>, 'contacts' | 'projects' | 'suggestedNumber' | 'dueDays'>;
  /** Something to check before creating the invoice. It never blocks. */
  caution?: string;
  confirmUnpaid: boolean;
  onConfirmUnpaid: (confirmed: boolean) => void;
  onField: (key: string, value: string) => void;
  onFields: (fields: Data) => void;
  onClient: (id: string) => void;
  onLines: (lines: InvoiceLine[]) => void;
  /** Saves in the background and gives the first problem to fix, or null. `newId` names what this page creates: sent twice, it gives one invoice. */
  onSave: (newId: string) => InvoiceFieldError | null;
  /** Drops what is typed, and what a refused save had kept. False when the answer is to keep it. */
  onDiscard: () => boolean;
  onBack: () => void;
  onOpen: (id: string) => void;
  preview: () => Promise<Blob>;
  /** The PDF kept in Google Drive, for an invoice whose file must be fixed there. The download gives what went wrong, or an empty text. */
  archive?: { busy: boolean; onDownload: () => Promise<string> };
};

const formId = 'studio-invoice-form';
/** Fields of a correction that have no control of their own in the form. */
const hiddenFields = ['replacesInvoiceId', 'confirmUnpaid'];
const refusalOf = (failure?: SaveFailure): InvoiceFieldError | null => failure ? { field: hiddenFields.includes(failure.field || '') ? '' : failure.field || '', message: failure.reason } : null;

function pageTitle({ status, data, original }: InvoiceView): string {
  if (status === 'missing') return 'Facture introuvable';
  if (status === 'blocked') return original ? 'Avoir impossible' : 'Rectificative impossible';
  if (data.issuedAt || status === 'problem') return `${data.replacesInvoiceId ? 'Rectificative' : 'Facture'} ${data.invoiceNumber || 'à corriger'}`;
  return data.historical === 'yes' ? 'Importer une facture' : data.replacesInvoiceId ? 'Nouvelle facture rectificative' : 'Nouvelle facture';
}

/** One invoice in place of the list: the document on one side, what is left to do on the other. */
export default function InvoicePage({ view, backLabel, tracking, revisions, editor, caution, confirmUnpaid, onConfirmUnpaid, onField, onFields, onClient, onLines, onSave, onDiscard, onBack, onOpen, preview, archive }: Props) {
  const root = useRef<HTMLElement>(null);
  const creationId = useRef('');
  const [previewing, setPreviewing] = useState(false);
  const [archiveProblem, setArchiveProblem] = useState('');
  const [error, setError] = useState(() => refusalOf(view.failure));
  // A save refused while the page is open shows its reason here, in place of the notice at the bottom of the studio.
  const [failure, setFailure] = useState(view.failure);
  if (view.failure !== failure) { setFailure(view.failure); setError(refusalOf(view.failure)); }

  const { status, data } = view;
  const issued = !!data.issuedAt;
  const historical = data.historical === 'yes';
  const correcting = !issued && !!data.replacesInvoiceId;
  const replaced = !!tracking?.successor;
  const editable = !issued || view.base.unsent === 'yes';
  const ready = status === 'ready';
  const pending = ready && (!issued || view.dirty || (!!view.failure && !view.stuck));
  const previewable = ready && editable && !historical && !replaced;
  const notice = view.stuck ? `Ta dernière modification n’a pas été enregistrée. ${contentLocked}` : error && !error.field ? error.message : view.failure ? 'Pas encore enregistré.' : '';
  const refused = notice && <p className="studio-error studio-form-error" role="alert" tabIndex={-1}>{notice}</p>;
  const price = linesTotal(linesForDraft(data)); const taken = invoiceCents(data.deductedAmount) ?? 0;
  const written = (cents: number | null) => displayCents(cents, invoiceLanguage(data.language));
  const total = written(price === null ? null : price - taken);

  useEffect(() => {
    if (!error) return;
    const field = error.field ? root.current?.querySelector<HTMLElement>(`[data-invoice-field="${CSS.escape(error.field)}"]`) : null;
    const target = field || root.current?.querySelector<HTMLElement>('.studio-form-error');
    target?.focus({ preventScroll: true });
    // The message without a field sits beside the buttons, always in view.
    if (field) field.scrollIntoView({ block: 'center' });
  }, [error]);

  const corrected = (...fields: string[]) => setError(current => current && fields.includes(current.field) ? null : current);
  /** Once saved or dropped, the buttons go away: the state of the invoice takes the focus, or its title while it is being created. */
  const keepTitle = () => keepFocus(() => root.current?.querySelector<HTMLElement>('.studio-invoice-side h2[tabindex]') || root.current?.querySelector('h1'));
  function discard() {
    if (!onDiscard()) return;
    setError(null);
    keepTitle();
  }
  function closePreview() {
    setPreviewing(false);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[data-preview-button]')?.focus());
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!pending || previewing) return;
    creationId.current ||= crypto.randomUUID();
    setError(onSave(creationId.current));
    keepTitle();
  }

  const head = <header className="studio-invoice-head">
    <button type="button" className="studio-invoice-back" onClick={onBack}><ArrowLeft size={16} aria-hidden="true"/>{backLabel}</button>
    <div>
      <div><h1 id="studio-invoice-title" tabIndex={-1}>{pageTitle(view)}</h1>{issued && data.client && <p>{data.client}</p>}</div>
      {issued && <div><strong>{data.amount ? total : ''}</strong>{taken > 0 && <p>{written(price)} moins l’avoir {data.deductsCreditNumber}</p>}</div>}
    </div>
  </header>;

  if (status === 'missing' || status === 'blocked' || status === 'problem') return <section ref={root} className="studio-invoice-page" aria-labelledby="studio-invoice-title">
    {head}
    <div className="studio-panel studio-invoice-stop">
      <p>{status === 'missing' ? 'Elle n’est pas dans Google Drive : elle a pu être supprimée, ou son adresse est fausse.' : status === 'problem' ? view.item?.problem : view.reason}</p>
      {status === 'problem' && view.item?.driveUrl && <a className="studio-secondary" href={view.item.driveUrl} target="_blank" rel="noreferrer">Ouvrir dans Google Drive ↗</a>}
      {archive && <button type="button" className="studio-secondary" disabled={archive.busy} onClick={() => { setArchiveProblem(''); void archive.onDownload().then(setArchiveProblem); }}>{archive.busy ? 'Préparation du PDF…' : 'Télécharger le PDF'}</button>}
      {archiveProblem && <p className="studio-error" role="alert">{archiveProblem}</p>}
      {view.linkedId && <button type="button" className="studio-secondary" onClick={() => onOpen(view.linkedId!)}>Ouvrir la facture</button>}
    </div>
  </section>;

  const previewButton = <button type="button" data-preview-button="" onClick={() => setPreviewing(true)}>Aperçu</button>;
  return <section ref={root} className="studio-invoice-page" aria-labelledby="studio-invoice-title"
    onKeyDown={event => { if (event.key === 'Escape' && previewing) closePreview(); }}>
    {head}
    <div className="studio-invoice-layout">
      {status === 'creating' && <aside className="studio-panel studio-invoice-side" aria-label="Suivi de la facture"><section role="status">
        <h2>{historical ? 'Import en cours…' : 'Création en cours…'}</h2>
        <p>{historical ? 'Son PDF part vers Google Drive.' : 'Son numéro et son PDF arrivent.'} Tu peux déjà faire autre chose.</p>
      </section></aside>}
      {tracking && <InvoiceTracking {...tracking} held={pending} onPreview={previewable && !pending && !previewing ? () => setPreviewing(true) : undefined}/>}
      <form id={formId} className="studio-invoice-form" onSubmit={submit}>
        {previewing && <InvoicePreview provisional={!issued} build={preview}/>}
        <fieldset className="studio-invoice-fields" disabled={!ready || replaced} hidden={previewing}>
          {correcting && ready && <div className="studio-correction-notice">
            <label><input type="checkbox" required checked={confirmUnpaid} onChange={event => { corrected(''); onConfirmUnpaid(event.target.checked); }}/> J’ai vérifié qu’aucun règlement n’a été reçu pour {data.replacesInvoiceNumber}.</label>
          </div>}
          <InvoiceEditor {...editor} data={data} fieldError={error || undefined} editable={editable} frozen={!ready || replaced}
            onOriginal={fields => { corrected('sourcePdf'); onFields(fields); }}
            onChange={(key, value) => { corrected(key, ...(key === 'dueDateMode' || key === 'issueDate' ? ['dueDate'] : [])); onField(key, value); }}
            onSelectClient={id => { corrected('client', 'clientAddress'); onClient(id); }}
            onLinesChange={lines => { corrected('lines'); onLines(lines); }}/>
        </fieldset>
        <InvoiceRevisionHistory revisions={revisions}/>
      </form>
      {previewing ? <div className="studio-invoice-bar" data-beside="">
        <button type="button" className={tracking ? 'studio-secondary' : 'studio-primary'} onClick={closePreview}>Revenir à la saisie</button>
      </div> : pending ? <div className="studio-invoice-bar" data-new={!issued && !view.failure ? '' : undefined}>
        {refused}
        {caution && <p className="studio-invoice-caution" role="status">{caution}</p>}
        {editable && !historical && <p className="studio-invoice-bar-total"><span>{taken ? 'Reste à payer' : 'Total'}</span><strong>{total}</strong></p>}
        <button type="submit" form={formId} className="studio-primary">{issued ? 'Enregistrer' : historical ? 'Importer la facture' : correcting ? 'Créer la rectificative' : 'Créer la facture'}</button>
        {previewable && previewButton}
        <button type="button" className="studio-invoice-cancel" onClick={!issued && !view.failure ? onBack : discard}>{issued ? <>Annuler<span className="studio-invoice-cancel-what"> les modifications</span></> : view.failure ? 'Abandonner' : 'Annuler'}</button>
      </div> : view.stuck && <div className="studio-invoice-bar" data-beside="">
        {refused}
        <button type="button" className="studio-secondary" onClick={discard}>Abandonner cette modification</button>
      </div>}
    </div>
  </section>;
}
