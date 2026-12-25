import { linesForDraft, linesTotal } from './studio-invoice-lines';

/** The problem of a sent invoice whose content no longer matches its fingerprint (shared with the studio page). */
export const modifiedAfterSendProblem = 'Facture modifiée après son envoi';
export const invoiceTerms = {
  taxRegime: 'franchise',
  discountTerms: 'Aucun escompte pour paiement anticipé.',
  latePenalty: 'Pénalités de retard : taux de refinancement de la BCE applicable majoré de 10 points, à compter du lendemain de l’échéance.',
  recoveryTerms: 'Indemnité forfaitaire pour frais de recouvrement : 40 € en cas de retard de paiement entre professionnels.',
};
export function invoiceNumberParts(value: string): { prefix: string; digits: string; number: number } | null {
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/.test(value)) return null;
  const m = value.match(/^(.*?)(\d+)$/);
  if (!m || m[2].length > 8) return null;
  return { prefix: m[1], digits: m[2], number: Number(m[2]) };
}
export function invoiceNumberKey(value: string): string {
  const p = invoiceNumberParts(value);
  return p ? `${p.prefix.toUpperCase().replace(/[^A-Z0-9]/g, '')}:${p.number}` : value.toUpperCase();
}
export function invoicePdfFilename(value?: string): string {
  const number = value?.trim() || 'sans-numero';
  const parts = invoiceNumberParts(number);
  if (parts && /^INV[._/-]*$/i.test(parts.prefix)) {
    return `INV${String(parts.number).padStart(3, '0')}.pdf`;
  }
  return `${number.replace(/[^A-Za-z0-9._-]/g, '-')}.pdf`;
}
export function followingInvoiceNumber(value: string): string | null {
  const p = invoiceNumberParts(value);
  if (!p || p.number >= 99999999) return null;
  return p.prefix + String(p.number + 1).padStart(p.digits.length, '0');
}
export const parisDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date());
/** Legal ceiling of a payment delay between businesses, counted from the invoice date (article L441-10 of the Code de commerce). */
export const maxDueDays = 60;
export function dueDateAfter(issueDate: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) return '';
  const date = new Date(issueDate + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== issueDate) return '';
  date.setUTCDate(date.getUTCDate() + days);
  return date.getUTCFullYear() <= 9999 ? date.toISOString().slice(0, 10) : '';
}

export type InvoiceFieldError = { field: string; message: string };

export function validInvoiceDate(value?: string): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(value + 'T12:00:00Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
}

type InvoiceRecord = { id?: string; kind: string; data: Record<string, string> };

/** A credit note (« avoir »): it cancels all or part of a paid invoice. Its amount is kept positive, and it is no revenue by itself. */
export const isCredit = (data: Record<string, string>): boolean => !!data.creditsInvoiceId;

/** Derive the replacement state from the children, leaving every original untouched. */
export function supersededInvoiceIds(records: InvoiceRecord[]): Set<string> {
  const issuedIds = new Set(records.filter(r => r.kind === 'invoice' && r.data.issuedAt && r.id).map(r => r.id!));
  return new Set(records.filter(r => r.kind === 'invoice' && r.data.issuedAt && r.data.replacesInvoiceId && issuedIds.has(r.data.replacesInvoiceId)).map(r => r.data.replacesInvoiceId));
}

export function invoiceRectificationProblem(original: Record<string, string>): string | null {
  if (isCredit(original)) return 'Un avoir ne se rectifie pas.';
  if (!original.issuedAt || original.unsent === 'yes') return 'La facture originale doit être créée et déjà envoyée.';
  // Paid markers win over a contradictory unpaid label, including an unknown payment.
  if (original.status !== 'Non payé' || original.paidAt || original.paymentUnconfirmed === 'yes') return 'La facture originale doit être confirmée non payée. Une facture payée ou au paiement inconnu ne peut pas être remplacée.';
  if (!invoiceNumberParts(original.invoiceNumber || '') || !validInvoiceDate(original.issueDate)) return 'Le numéro et la date de la facture originale doivent être valides.';
  if (Number((original.vat || '0').replace(',', '.')) !== 0 || (original.taxRegime && original.taxRegime !== 'franchise')) return 'La rectificative proposée concerne seulement les factures en franchise de TVA.';
  return null;
}

export function invoiceReplacementProblem(original: Record<string, string>, replacement: Record<string, string>): string | null {
  const problem = invoiceRectificationProblem(original);
  if (problem) return problem;
  if (!validInvoiceDate(replacement.issueDate) || replacement.issueDate < original.issueDate) return 'La date de la rectificative ne peut pas précéder celle de la facture originale.';
  return null;
}

/** Historical send dates are separate from the once-recorded sentAt stamp. */
export function invoiceSendDates(data: Record<string, string>): string[] {
  let history: unknown = [];
  try { history = JSON.parse(data.sendHistory || '[]'); } catch { /* Older records can omit history. */ }
  return [...new Set([data.sentAt, ...(Array.isArray(history) ? history : [])].filter((day): day is string => typeof day === 'string' && validInvoiceDate(day)))].sort();
}

export function invoiceSendUpdate(data: Record<string, string>, sentOn: unknown, today: string, lastAllowedDay?: string): { data?: Record<string, string>; error?: string } {
  if (!data.issuedAt) return { error: 'Crée d’abord cette facture.' };
  if (typeof sentOn !== 'string' || !validInvoiceDate(sentOn) || !validInvoiceDate(data.issueDate) || sentOn < data.issueDate || sentOn > today) return { error: 'La date d’envoi doit être une date réelle entre la date de facture et aujourd’hui.' };
  if (lastAllowedDay && sentOn > lastAllowedDay) return { error: 'L’envoi de l’original ne peut pas être postérieur à sa facture rectificative.' };
  const dates = [...new Set([...invoiceSendDates(data), sentOn])].sort();
  if (dates.length > 2000) return { error: 'La capacité de l’historique d’envoi est atteinte.' };
  const sendHistory = JSON.stringify(dates);
  return { data: { ...data, unsent: '', sentAt: data.sentAt || (data.unsent === 'yes' ? sentOn : ''), sendHistory } };
}

/** Validate restored links against the records that will actually survive the additive restore. */
export function invoiceReplacementLinksProblem(records: InvoiceRecord[]): string | null {
  const byId = new Map(records.filter(r => r.id).map(r => [r.id!, r]));
  const parents = new Set<string>();
  for (const record of records) {
    if (record.kind !== 'invoice') continue;
    const data = record.data;
    if (!data.replacesInvoiceId) {
      if (data.replacesInvoiceNumber || data.replacesInvoiceDate || data.replacesInvoiceDueDate) return 'Référence de facture rectificative incomplète.';
      continue;
    }
    const parent = byId.get(data.replacesInvoiceId);
    if (!parent || parent.kind !== 'invoice' || parent.id === record.id || parents.has(parent.id!) || !data.issuedAt || data.historical === 'yes') return 'Lien de facture rectificative invalide ou déjà utilisé.';
    const original = parent.data;
    const problem = invoiceReplacementProblem(original, data);
    if (problem) return problem;
    const issueProblem = invoiceIssueProblem(data);
    if (issueProblem) return issueProblem.message;
    if (data.replacesInvoiceNumber !== original.invoiceNumber || data.replacesInvoiceDate !== original.issueDate || data.replacesInvoiceDueDate !== (validInvoiceDate(original.dueDate) ? original.dueDate : '')) return 'La référence de la rectificative ne correspond pas à la facture originale.';
    if (!invoiceNumberParts(data.invoiceNumber || '') || invoiceNumberKey(data.invoiceNumber || '') === invoiceNumberKey(original.invoiceNumber)) return 'La rectificative doit porter un nouveau numéro.';
    const childNumber = invoiceNumberParts(data.invoiceNumber)!;
    const parentNumber = invoiceNumberParts(original.invoiceNumber)!;
    if (childNumber.prefix.toUpperCase().replace(/[^A-Z0-9]/g, '') === parentNumber.prefix.toUpperCase().replace(/[^A-Z0-9]/g, '') && childNumber.number <= parentNumber.number) return 'Le numéro de la rectificative doit suivre celui de la facture originale.';
    if (invoiceSendDates(original).some(day => day > data.issueDate)) return 'L’historique d’envoi de l’original dépasse la date de la rectificative.';
    // Follow every ancestor to reject cycles, even when the dates are equal.
    const visited = new Set<string>([record.id!]);
    let ancestor: InvoiceRecord | undefined = parent;
    while (ancestor) {
      if (visited.has(ancestor.id!)) return 'Cycle de factures rectificatives interdit.';
      visited.add(ancestor.id!);
      ancestor = byId.get(ancestor.data.replacesInvoiceId);
    }
    parents.add(parent.id!);
  }
  return null;
}

/** What every document needs, invoice or credit note: who it comes from and who it is for. */
export function invoicePartiesProblem(data: Record<string, string>): InvoiceFieldError | null {
  if (!data.seller || !data.sellerAddress || !/\bEI\b|entrepreneur individuel/i.test(data.seller)) {
    return { field: 'seller', message: 'Complète le nom avec la mention EI et l’adresse dans « Mes coordonnées de facturation ».' };
  }
  if (!/^\d{14}$/.test((data.sellerSiret || '').replace(/\s/g, ''))) {
    return { field: 'sellerSiret', message: 'Vérifie ton SIRET dans « Mes coordonnées de facturation ».' };
  }
  if (!data.client) return { field: 'client', message: 'Renseigne le nom du client.' };
  if (!data.clientAddress) {
    return { field: 'clientAddress', message: data.clientId
      ? 'Renseigne l’adresse de facturation dans la fiche de ce client.'
      : 'Renseigne l’adresse de facturation du client.' };
  }
  return null;
}

export function invoiceIssueProblem(data: Record<string, string>): InvoiceFieldError | null {
  const parties = invoicePartiesProblem(data);
  if (parties) return parties;
  const dates = {
    issueDate: 'Vérifie la date de facture.',
    serviceDate: 'Vérifie la date de prestation.',
    dueDate: 'Vérifie la date d’échéance.',
  };
  for (const [field, message] of Object.entries(dates)) {
    const value = data[field];
    const timestamp = Date.parse(value + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
      return { field, message };
    }
  }
  if (data.dueDate < data.issueDate && !(data.replacesInvoiceId && validInvoiceDate(data.replacesInvoiceDate) && data.replacesInvoiceDate <= data.issueDate && validInvoiceDate(data.replacesInvoiceDueDate) && data.dueDate === data.replacesInvoiceDueDate)) return { field: 'dueDate', message: 'L’échéance ne peut pas précéder la date de facture.' };
  // A correction keeps the due date of its original, whatever its own date: only a date chosen here is held to the ceiling.
  const inheritedDueDate = !!data.replacesInvoiceId && data.dueDate === data.replacesInvoiceDueDate;
  if (!inheritedDueDate && data.dueDate > dueDateAfter(data.issueDate, maxDueDays)) return { field: 'dueDate', message: `L’échéance ne peut pas dépasser ${maxDueDays} jours après la date de facture : c’est le plafond légal entre professionnels (art. L441-10 du Code de commerce).` };
  if (data.issueDate > parisDate()) return { field: 'issueDate', message: 'La date d’émission ne peut pas être dans le futur.' };
  if (data.taxRegime !== 'franchise' || Number((data.vat || '0').replace(',', '.')) !== 0) {
    return { field: 'conditions', message: 'Ce modèle concerne les prestations en franchise de TVA.' };
  }
  if (!data.iban) return { field: 'iban', message: 'Renseigne l’IBAN dans « Mes coordonnées de facturation ».' };
  if (!data.discountTerms || !data.latePenalty || !data.recoveryTerms) {
    return { field: 'conditions', message: 'Complète les conditions de paiement.' };
  }
  if (linesTotal(linesForDraft(data)) === null || !data.amount) {
    return { field: 'lines', message: 'Renseigne le nom, une quantité positive et un prix valide pour chaque ligne.' };
  }
  return null;
}

// Retain the existing validator interface for callers that only need the message.
export function invoiceIssueError(data: Record<string, string>): string | null {
  return invoiceIssueProblem(data)?.message ?? null;
}

type IssuedInvoice = { id: string; data: Record<string, string> };

/**
 * The only created invoice that may be deleted: the latest one, carrying the highest number of its series,
 * never marked as sent, unpaid and not an imported original. Deleting it leaves no gap in the numbering.
 */
export function deletableInvoiceId(invoices: IssuedInvoice[]): string | null {
  const issued = invoices.filter(item => item.data.issuedAt && !isCredit(item.data));
  const created = issued.filter(item => item.data.historical !== 'yes');
  const last = created.reduce<IssuedInvoice | null>((latest, item) => !latest || item.data.issuedAt > latest.data.issuedAt ? item : latest, null);
  if (!last) return null;
  const data = last.data;
  if (data.sentAt || invoiceSendDates(data).length || data.paidAt || data.paymentUnconfirmed === 'yes' || ['Payé', 'Encaissé'].includes(data.status)) return null;
  if (issued.some(item => item.data.replacesInvoiceId === last.id)) return null;
  const parts = invoiceNumberParts(data.invoiceNumber || '');
  if (!parts || data.numberConflict === 'yes') return null;
  const series = parts.prefix.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const higher = issued.some(item => {
    if (item.id === last.id) return false;
    const other = invoiceNumberParts(item.data.invoiceNumber || '');
    return !!other && other.prefix.toUpperCase().replace(/[^A-Z0-9]/g, '') === series && other.number >= parts.number;
  });
  return higher ? null : last.id;
}

/** Numbering profile after deleting the invoice that carried `number`, so that the next invoice reuses it. */
export function rewoundSequence(profile: Record<string, string>, number: string): Record<string, string> {
  const parts = invoiceNumberParts(number);
  if (!parts) return profile;
  const previousNumber = parts.number - 1;
  const updated = { ...profile };
  if (!profile.invoiceLastNumber || invoiceNumberKey(profile.invoiceLastNumber) === invoiceNumberKey(number)) {
    updated.invoiceLastNumber = previousNumber > 0 ? parts.prefix + String(previousNumber).padStart(parts.digits.length, '0') : '';
  }
  if (parts.prefix.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === 'INV' && Number(profile.invoiceSequence || 0) >= parts.number) {
    updated.invoiceSequence = String(previousNumber);
  }
  return updated;
}
