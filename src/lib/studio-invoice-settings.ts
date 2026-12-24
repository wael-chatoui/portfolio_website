// Settings of the new invoices, kept in the billing profile (Profil.md). Pure: shared by the page and clean().
// They only shape new invoices and drafts: a created invoice carries its own copy of every value.
import { invoiceTerms } from './studio-invoice-policy';
import type { InvoiceBillingMode } from './studio-invoice-lines';
import type { InvoiceLanguage } from './studio-invoice-i18n';

export const invoiceSettingKeys = ['invoiceDueDays', 'invoiceBillingMode', 'invoiceLanguage', 'invoicePaymentLine', 'invoiceThanks', 'invoiceDiscountTerms', 'invoiceLatePenalty', 'invoiceRecoveryTerms'] as const;
export type InvoiceSettingKey = typeof invoiceSettingKeys[number];

export const defaultDueDays = 30;
/** Legal ceiling between businesses, counted from the invoice date (article L441-10 of the Code de commerce). */
export const maxDueDays = 60;
/** The two printed lines sit in a block of fixed room at the bottom of the PDF. */
export const maxPrintedLine = 200;

export type InvoiceSettings = {
  dueDays: number; billingMode: InvoiceBillingMode; language: InvoiceLanguage;
  discountTerms: string; latePenalty: string; recoveryTerms: string;
  /** Empty: the PDF prints its own wording, translated. */
  paymentLine: string; thanks: string;
};

const dueDaysOf = (value?: string) => value && /^\d{1,2}$/.test(value) && Number(value) <= maxDueDays ? Number(value) : null;
const mentionsForty = (value: string) => /(?<![\d.,])40(?:[.,]00)?\s*(?:€|euros?\b|EUR\b)|€\s*40(?![\d])/i.test(value);
const mentionsRate = (value: string) => /%|taux|\brate\b|\bpoints?\b/i.test(value);

/** The first setting that cannot be used, or null. An empty setting takes its default. */
export function invoiceSettingsProblem(data: Record<string, string | undefined>): { field: InvoiceSettingKey; message: string } | null {
  const days = data.invoiceDueDays;
  if (days && dueDaysOf(days) === null) return { field: 'invoiceDueDays', message: /^\d+$/.test(days) && Number(days) > maxDueDays
    ? `Le délai ne peut pas dépasser ${maxDueDays} jours après la date de facture : c’est le plafond légal entre professionnels (art. L441-10 du Code de commerce).`
    : `Saisis un nombre entier de jours, de 0 (à réception) à ${maxDueDays}.` };
  if (data.invoiceBillingMode && !['services', 'daily'].includes(data.invoiceBillingMode)) return { field: 'invoiceBillingMode', message: 'Choisis « Prestations » ou « TJM ».' };
  if (data.invoiceLanguage && !['fr', 'en'].includes(data.invoiceLanguage)) return { field: 'invoiceLanguage', message: 'Choisis le français ou l’anglais.' };
  for (const field of ['invoicePaymentLine', 'invoiceThanks'] as const) if ((data[field] || '').length > maxPrintedLine) return { field, message: `${maxPrintedLine} caractères au plus.` };
  for (const field of ['invoiceDiscountTerms', 'invoiceLatePenalty', 'invoiceRecoveryTerms'] as const) if ((data[field] || '').length > 300) return { field, message: '300 caractères au plus.' };
  // Both are compulsory mentions between businesses: a custom wording must still say what they are about.
  if (data.invoiceLatePenalty?.trim() && !mentionsRate(data.invoiceLatePenalty)) return { field: 'invoiceLatePenalty', message: 'Indique le taux des pénalités : c’est une mention obligatoire.' };
  if (data.invoiceRecoveryTerms?.trim() && !mentionsForty(data.invoiceRecoveryTerms)) return { field: 'invoiceRecoveryTerms', message: 'Garde le montant de 40 € : c’est une mention obligatoire.' };
  return null;
}

/** The settings in force. A value refused above (a file edited by hand) is ignored in favour of the default. */
export function invoiceSettings(profile: Record<string, string> | null): InvoiceSettings {
  const value = (key: InvoiceSettingKey) => {
    const text = (profile?.[key] || '').trim();
    return text && !invoiceSettingsProblem({ [key]: text }) ? text : '';
  };
  return {
    dueDays: dueDaysOf(value('invoiceDueDays')) ?? defaultDueDays,
    billingMode: value('invoiceBillingMode') === 'services' ? 'services' : 'daily',
    language: value('invoiceLanguage') === 'en' ? 'en' : 'fr',
    discountTerms: value('invoiceDiscountTerms') || invoiceTerms.discountTerms,
    latePenalty: value('invoiceLatePenalty') || invoiceTerms.latePenalty,
    recoveryTerms: value('invoiceRecoveryTerms') || invoiceTerms.recoveryTerms,
    paymentLine: value('invoicePaymentLine'),
    thanks: value('invoiceThanks'),
  };
}
