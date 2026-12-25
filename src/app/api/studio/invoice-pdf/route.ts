import { maxInvoicePdfBytes, saveInvoicePdf } from '@/lib/studio-service';
import { send, serviceOptions, withStudio } from '@/lib/studio-route';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// The browser generates the PDF of an issued invoice once, then sends the same bytes here.
export const POST = (request: Request) => withStudio(request, true, async store => {
  if (Number(request.headers.get('content-length') || 0) > maxInvoicePdfBytes) return send({ status: 413, body: { error: 'Le fichier doit être un PDF de moins de 2 Mo.' } });
  const bytes = new Uint8Array(await request.arrayBuffer());
  const { searchParams } = new URL(request.url);
  return send(await saveInvoicePdf(store, searchParams.get('id') || '', bytes, { ...serviceOptions, pdfVersion: Number(searchParams.get('v') || 1) }));
});
