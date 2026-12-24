import { invoiceSettingKeys, invoiceSettings } from './studio-invoice-settings';
import { dueDateAfter, invoiceTerms, parisDate, followingInvoiceNumber, validInvoiceDate } from './studio-invoice-policy';
import { formatCents, invoiceBillingMode, linesForDraft, linesTotal } from './studio-invoice-lines';
export const billingProfileId = '18f147f3-e2bd-4c42-9c0c-9652e2d55881';
export type BillingProfile = Record<string, string>;

export function newInvoice(profile: BillingProfile | null): Record<string, string> {
  const issueDate = parisDate();
  const { dueDays, billingMode, language, discountTerms, latePenalty, recoveryTerms, paymentLine, thanks } = invoiceSettings(profile);
  return { taxRegime: invoiceTerms.taxRegime, discountTerms, latePenalty, recoveryTerms, language, billingMode, issueDate, dueDateMode:'default', dueDate: dueDateAfter(issueDate, dueDays), seller: profile?.name ? (/\bEI\b|entrepreneur individuel/i.test(profile.name) ? profile.name : profile.name + ' EI') : '', sellerAddress: profile?.registeredAddress || '', siren: profile?.siren || '', sellerSiret: profile?.siret || '', iban: profile?.iban || '', paymentTerms: 'Paiement par virement bancaire', paymentLine, thanks, status: 'Non payé', declared: 'yes' };
}

/** An imported original describes a PDF that already exists: the settings of the new invoices do not apply to it. */
export function newImportedInvoice(profile: BillingProfile | null): Record<string, string> {
  const own = profile && Object.fromEntries(Object.entries(profile).filter(([key]) => !(invoiceSettingKeys as readonly string[]).includes(key)));
  return { ...newInvoice(own), historical: 'yes', issueDate: '', dueDate: '', dueDateMode: 'custom', invoiceNumber: '', paymentUnconfirmed: 'yes' };
}

/** Fields of a draft that fall back to the profile and the settings when the file leaves them empty. */
const draftDefaults = ['sellerAddress', 'siren', 'sellerSiret', 'iban', 'paymentTerms', 'paymentLine', 'thanks', 'language', 'taxRegime', 'discountTerms', 'latePenalty', 'recoveryTerms'];

export function editableInvoice(data: Record<string,string>, profile: BillingProfile | null): Record<string,string> {
  if (data.issuedAt) return data;
  const defaults = newInvoice(profile);
  const result: Record<string,string> = { ...defaults, ...data, billingMode: invoiceBillingMode(data.billingMode) };
  for (const key of draftDefaults) result[key] = data[key] || defaults[key] || '';
  const seller = data.seller || profile?.name || '';
  result.seller = seller && !/\bEI\b|entrepreneur individuel/i.test(seller) ? seller + ' EI' : seller;
  result.issueDate = data.issueDate || parisDate();
  if (data.historical === 'yes' || data.dueDate) {
    result.dueDateMode = 'custom';
    result.dueDate = data.dueDate || '';
  } else {
    result.dueDate = dueDateAfter(result.issueDate, invoiceSettings(profile).dueDays);
  }
  return result;
}

export function newRectifyingInvoice(id: string, original: Record<string, string>, profile: BillingProfile | null): Record<string, string> {
  const data = newInvoice(profile);
  for (const key of [
    'language', 'name', 'clientId', 'client', 'clientAddress', 'clientAddressSource', 'clientEmail',
    'clientWarning', 'clientSiret', 'clientSiren', 'clientVatNumber', 'serviceDate', 'purchaseOrder',
    'discountTerms', 'latePenalty', 'recoveryTerms', 'paymentLine', 'thanks', 'projectId',
  ]) {
    if (original[key]) data[key] = original[key];
  }
  // The correction follows the original: a fictive invoice stays out of the declaration.
  data.declared = original.declared || '';
  const lines = linesForDraft(original);
  const total = linesTotal(lines);
  const originalDueDate = validInvoiceDate(original.dueDate) ? original.dueDate : '';
  return {
    ...data,
    billingMode: invoiceBillingMode(original.billingMode),
    items: JSON.stringify(lines),
    amount: total === null ? '' : formatCents(total),
    dueDateMode: originalDueDate ? 'custom' : 'default',
    dueDate: originalDueDate || data.dueDate,
    replacesInvoiceId: id,
    replacesInvoiceNumber: original.invoiceNumber,
    replacesInvoiceDate: original.issueDate,
    replacesInvoiceDueDate: originalDueDate,
  };
}

export function paymentStatus(value?: string): string {
  return value === 'Encaissé' || value === 'Payé' ? 'Payé' : 'Non payé';
}

export function nextInvoiceNumber(last?: string): string | null {
  if (!last) return null;
  return followingInvoiceNumber(/^\d{1,8}$/.test(last) ? `INV${last.padStart(3, '0')}` : last);
}
