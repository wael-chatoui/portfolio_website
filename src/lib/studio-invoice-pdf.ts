import { jsPDF } from 'jspdf';
import { displayCents, invoiceBillingMode, lineTotal, linesForDraft, linesTotal } from './studio-invoice-lines';
import { dueCents, invoiceCents } from './studio-collection';
import { invoicePdfFilename, isCredit } from './studio-invoice-policy';
import { formatIban } from './studio-iban';

import { creditText, deductionText, invoiceLanguage, invoiceText, invoiceDate, invoiceQuantity, invoiceReplacementText, invoiceTermsText } from './studio-invoice-i18n';

/** Create a selectable, paginated PDF from the recorded invoice, or credit note, and an embedded font. */
export function createInvoicePdf(data: Record<string, string>, font: Uint8Array, { preview = false }: { preview?: boolean } = {}): ArrayBuffer {
  const lines = linesForDraft(data);
  const language = invoiceLanguage(data.language); const t = invoiceText[language];
  const credit = isCredit(data); const title = credit ? t.credit : t.invoice;
  const deduction = deductionText(data, language);
  // Nothing is asked for by a credit note, nor by an invoice that a credit note pays entirely.
  const toPay = !credit && !(deduction && dueCents(data) === 0);
  const reference = creditText(data, language) || invoiceReplacementText(data, language);
  const terms = invoiceTermsText(data, language);
  const daily = invoiceBillingMode(data.billingMode) === 'daily';
  const supplied = (value?: string) => value || t.missing;
  const formatDate = (value?: string) => invoiceDate(value, language);
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  let binary = '';
  for (let i = 0; i < font.length; i += 8192) binary += String.fromCharCode(...font.subarray(i, i + 8192));
  doc.addFileToVFS('NotoSans.ttf', btoa(binary));
  doc.addFont('NotoSans.ttf', 'NotoSans', 'normal');
  doc.setFont('NotoSans');
  doc.setProperties({ title: `${preview ? `${t.preview} - ` : ''}${title} ${data.invoiceNumber || ''}`.trim() });
  const width = doc.internal.pageSize.getWidth(); const height = doc.internal.pageSize.getHeight();
  const left = 46; const right = width - left; const contentWidth = right - left;
  const ink = '#243022'; const muted = '#65745f'; const lineColor = '#cbd2c7';
  let y = 55;
  const smallHeading = (label: string, x: number, yy: number, align: 'left' | 'right' = 'left') => { doc.setFontSize(9); doc.setTextColor(muted); doc.text(label.toUpperCase(), x, yy, { align }); };
  const rule = (yy: number) => { doc.setDrawColor(lineColor); doc.line(left, yy, right, yy); };
  const ensure = (space: number) => { if (y + space > height - 66) { doc.addPage(); y = 56; } };
  const wrapped = (value: string, x: number, yy: number, maxWidth: number, size = 10) => {
    doc.setFontSize(size); doc.setTextColor(ink);
    const parts: string[] = doc.splitTextToSize(value, maxWidth);
    doc.text(parts, x, yy, { lineHeightFactor: 1.35 });
    return yy + parts.length * size * 1.35;
  };
  doc.setTextColor(ink); doc.setFontSize(22); doc.text(title, left, y + 28);
  doc.setFontSize(10); doc.setTextColor(muted); doc.text(formatDate(data.issueDate), right, y + 5, { align: 'right' });
  if (data.invoiceNumber) { doc.setFontSize(11); doc.setTextColor(ink); doc.text(`${t.numberPrefix} ${data.invoiceNumber}`, right, y + 27, { align: 'right' }); }
  y += 50; rule(y); y += 26;
  if (reference) y = wrapped(reference, left, y, contentWidth) + 18;
  const columnWidth = (contentWidth - 28) / 2;
  smallHeading(t.from, left, y); smallHeading(t.to, left + columnWidth + 28, y);
  const seller = [supplied(data.seller), supplied(data.sellerAddress), data.sellerSiret ? `SIRET : ${data.sellerSiret}` : data.siren ? `SIREN : ${data.siren}` : `SIRET : ${t.missing}`].join('\n');
  const client = [supplied(data.client), supplied(data.clientAddress), data.clientSiret ? `SIRET : ${data.clientSiret}` : data.clientSiren ? `SIREN : ${data.clientSiren}` : ''].filter(Boolean).join('\n');
  const y1 = wrapped(seller, left, y + 18, columnWidth); const y2 = wrapped(client, left + columnWidth + 28, y + 18, columnWidth);
  y = Math.max(y1, y2) + 25;
  if (data.purchaseOrder) { y = wrapped(`${t.poShort} : ${data.purchaseOrder}`, left, y, contentWidth, 9) + 12; }
  const cols = [left + contentWidth * .57, left + contentWidth * .72, left + contentWidth * .86, right];
  const header = () => { smallHeading(daily ? t.mission : t.service, left, y); smallHeading(daily ? t.daysShort : t.quantityShort, cols[1] - 10, y, 'right'); smallHeading(daily ? t.dailyRateShort : t.price, cols[2] - 10, y, 'right'); smallHeading(t.total, right, y, 'right'); y += 11; rule(y); y += 17; };
  ensure(80); header();
  for (const line of lines) {
    doc.setFontSize(10);
    const name: string[] = doc.splitTextToSize(line.name, contentWidth * .53);
    doc.setFontSize(9);
    const description: string[] = line.description ? doc.splitTextToSize(line.description, contentWidth * .53) : [];
    const rowHeight = Math.max(28, name.length * 14 + description.length * 12 + 16);
    if (y + rowHeight > height - 66) { doc.addPage(); y = 56; header(); }
    doc.setFontSize(10); doc.setTextColor(ink); doc.text(name, left, y, { lineHeightFactor: 1.4 });
    if (description.length) { doc.setFontSize(9); doc.setTextColor(muted); doc.text(description, left, y + name.length * 14, { lineHeightFactor: 1.33 }); }
    doc.setFontSize(9); doc.setTextColor(ink);
    doc.text(invoiceQuantity(line.quantity, language), cols[1] - 10, y, { align: 'right' });
    doc.text(displayCents(lineTotal({ ...line, quantity: '1' }), language), cols[2] - 10, y, { align: 'right' });
    doc.text(displayCents(lineTotal(line), language), right, y, { align: 'right' });
    y += rowHeight; rule(y - 5); y += 10;
  }
  // Custom wordings may take more lines than the default ones: keep the whole block on one page.
  const rowsOf = (value: string | undefined, size: number) => { if (!value) return 1; doc.setFontSize(size); return (doc.splitTextToSize(value, contentWidth) as string[]).length; };
  const extra = (rowsOf(data.paymentLine, 9) - 1) * 13 + (rowsOf(data.thanks, 10) - 1) * 14;
  const amountRow = (label: string, cents: number | null, size: number) => { doc.setFontSize(size); doc.setTextColor(ink); doc.text(label, left, y); doc.text(displayCents(cents, language), right, y, { align: 'right' }); };
  ensure(toPay ? 270 + extra + (deduction ? 22 : 0) : 160); y += 12;
  if (!credit) { amountRow(t.subtotal, linesTotal(lines), 10); y += 22; }
  if (deduction) { amountRow(deduction, -(invoiceCents(data.deductedAmount) ?? 0), 10); y += 22; }
  amountRow(credit ? t.creditTotal : t.amountDue, deduction ? dueCents(data) : linesTotal(lines), 14);
  y = wrapped(t.exemption, left, y + 23, contentWidth, 9);
  if (!toPay && !credit) y = wrapped(t.nothingToPay, left, y + 6, contentWidth, 10);
  if (!credit) {
    y += 34; smallHeading(t.serviceDate, left, y); if (toPay) smallHeading(t.dueHeading, left + columnWidth + 28, y);
    doc.setFontSize(10); doc.setTextColor(ink); doc.text(formatDate(data.serviceDate), left, y + 18); if (toPay) doc.text(formatDate(data.dueDate), left + columnWidth + 28, y + 18);
  }
  if (toPay) {
    y += 48; rule(y); y += 24;
    if (data.paymentLine) {
      doc.setFontSize(9); doc.setTextColor(muted);
      const rows: string[] = doc.splitTextToSize(data.paymentLine, contentWidth);
      doc.text(rows, left, y, { lineHeightFactor: 1.35 });
      y += (rows.length - 1) * 12;
    } else smallHeading(t.bankTransfer, left, y);
    y = wrapped(`IBAN : ${supplied(formatIban(data.iban))}`, left, y + 18, contentWidth, 10);
    y = wrapped(data.thanks || t.thanks, left, y + 12, contentWidth, 10) + 20;
    for (const term of [terms.discountTerms, terms.latePenalty, terms.recoveryTerms].filter(Boolean)) {
      doc.setFontSize(8);
      const rows: string[] = doc.splitTextToSize(term, contentWidth);
      ensure(rows.length * 11 + 9);
      doc.setTextColor(muted); doc.text(rows, left, y, { lineHeightFactor: 1.375 });
      y += rows.length * 11 + 9;
    }
  }
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page); doc.setFontSize(8); doc.setTextColor(muted);
    doc.text(`${title} ${data.invoiceNumber || ''}`, left, height - 34);
    doc.text(`${page} / ${pages}`, right, height - 34, { align: 'right' });
  }
  // The preview is the same document with a mark across every page, so that it cannot pass for an issued invoice.
  if (preview) for (let page = 1; page <= pages; page++) {
    doc.setPage(page); doc.saveGraphicsState();
    doc.setGState(doc.GState({ opacity: 0.16 }));
    doc.setFontSize(110); doc.setTextColor('#9b2c1f');
    const half = doc.getTextWidth(t.preview) / 2; const angle = 40 * Math.PI / 180;
    doc.text(t.preview, width / 2 - Math.cos(angle) * half, height / 2 + Math.sin(angle) * half, { angle: 40 });
    doc.restoreGraphicsState();
  }
  return doc.output('arraybuffer');
}

export async function downloadInvoicePdf(data: Record<string, string>): Promise<void> {
  const response = await fetch('/fonts/noto-sans-regular.ttf');
  if (!response.ok) throw new Error('Police indisponible');
  const bytes = createInvoicePdf(data, new Uint8Array(await response.arrayBuffer()));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const link = document.createElement('a'); link.href = url; link.download = invoicePdfFilename(data.invoiceNumber);
  document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
