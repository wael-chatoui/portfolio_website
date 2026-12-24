'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const wide = '(min-width: 651px)';
/** A PDF is shown in the page only where the browser can: phones open it in their own viewer instead. */
const canEmbed = () => navigator.pdfViewerEnabled !== false && window.matchMedia(wide).matches;
function subscribe(changed: () => void) {
  const query = window.matchMedia(wide);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
}

/** The PDF of the invoice as typed, with a mark across it. Nothing is created, numbered or sent to Drive. */
export default function InvoicePreview({ build, provisional }: { build: () => Promise<Blob>; provisional: boolean }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const embed = useSyncExternalStore(subscribe, canEmbed, () => false);
  const heading = useRef<HTMLHeadingElement>(null);
  // The form cannot change while the preview is open: the PDF is made once.
  const first = useRef(build);
  useEffect(() => {
    heading.current?.focus();
    let made = ''; let closed = false;
    first.current().then(blob => {
      if (closed) return;
      made = URL.createObjectURL(blob); setUrl(made);
    }).catch(problem => { if (!closed) setError(problem instanceof Error ? problem.message : 'Aperçu impossible. Réessaie.'); });
    return () => { closed = true; if (made) URL.revokeObjectURL(made); };
  }, []);
  return <section className="studio-preview" aria-labelledby="studio-preview-title">
    <h3 id="studio-preview-title" ref={heading} tabIndex={-1}>Aperçu de la facture</h3>
    <p>Rien n’est créé ni enregistré dans Drive. La mention «&nbsp;Aperçu&nbsp;» ne sera pas sur la facture.{provisional && ' Le numéro affiché est provisoire.'}</p>
    {error ? <p className="studio-error" role="alert">{error}</p> : !url ? <p role="status">Préparation de l’aperçu…</p> : <>
      {embed && <iframe title="PDF de l’aperçu" src={`${url}#view=FitH&navpanes=0`}/>}
      <a className="studio-secondary" href={url} target="_blank">{embed ? 'Ouvrir l’aperçu en grand ↗' : 'Ouvrir l’aperçu du PDF ↗'}</a>
    </>}
  </section>;
}
