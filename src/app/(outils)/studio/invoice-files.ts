import { linesForDraft, linesTotal } from '@/lib/studio-invoice-lines';

// The PDF of an invoice in the browser: made, previewed and downloaded here.

/** The one way a PDF is made: the archived invoice and the preview come from the same function. */
export async function renderInvoicePdf(data: Record<string, string>, options?: { preview: boolean }): Promise<Blob> {
  if (data.vat && Number(data.vat.replace(',', '.')) !== 0) throw new Error('Cette facture ancienne contient de la TVA et ne peut pas être exportée avec ce modèle.');
  const [{ createInvoicePdf }, font] = await Promise.all([
    import('@/lib/studio-invoice-pdf'),
    fetch('/fonts/noto-sans-regular.ttf').then(response => { if (!response.ok) throw new Error('Police indisponible'); return response.arrayBuffer(); }),
  ]);
  return new Blob([createInvoicePdf(data, new Uint8Array(font), options)], { type: 'application/pdf' });
}

export async function buildInvoicePdf(data: Record<string, string>): Promise<Blob> {
  if (linesTotal(linesForDraft(data)) === null) throw new Error('Vérifie les prestations enregistrées avant d’exporter le PDF.');
  return renderInvoicePdf(data);
}

/** What the preview prints: the values trimmed as the server stores them, with the number the invoice should get. */
export function previewData(data: Record<string, string>, suggested: string | null): Record<string, string> {
  const trimmed = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, (value || '').trim()]));
  // The number typed long ago in a draft is not the one it will get.
  const own = data.issuedAt || data.historical === 'yes' ? trimmed.invoiceNumber : '';
  return { ...trimmed, invoiceNumber: own || suggested || '' };
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
