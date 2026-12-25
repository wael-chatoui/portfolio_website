import { invoiceTerms, isCredit } from './studio-invoice-policy';

export type InvoiceLanguage = 'fr' | 'en';
export const invoiceLanguage = (value?: string): InvoiceLanguage => value === 'en' ? 'en' : 'fr';
const fr = {
  invoice:'Facture', preview:'APERÇU', replacesInvoice:'Annule et remplace la facture n°', dated:'du', number:'Numéro de facture', numberPrefix:'N°', from:'De', to:'À',
  service:'Prestation', services:'Prestations', name:'Nom de la prestation', description:'Description',
  quantity:'Quantité', quantityShort:'Qté', unitPrice:'Prix unitaire en €', price:'Prix', total:'Total',
  billingMode:'Mode de facturation', servicesMode:'Prestations', dailyMode:'TJM', mission:'Mission', missionName:'Nom de la mission',
  days:'Nombre de jours', daysShort:'Jours', dailyRate:'TJM en € / jour', dailyRateShort:'TJM',
  dailyHelp:'Nombre de jours × tarif journalier. Les fractions de journée sont acceptées, par exemple 0,5.',
  addMission:'+ Ajouter une mission', removeMission:'Supprimer cette mission',
  subtotal:'Total HT', amountDue:'Total à payer', issueDate:'Date de facture', serviceDate:'Date de prestation', dueDate:'Date limite de paiement',
  customDueDate:'Date personnalisée', dueSettingsHelp:'Le délai proposé se change dans Réglages, « Réglages des factures ».',
  dueHeading:'Échéance', payment:'Paiement', bankTransfer:'Paiement par virement bancaire', thanks:'Merci de votre confiance',
  exemption:'TVA non applicable, art. 293 B du CGI.', missing:'À renseigner', billingCheck:'Coordonnées de facturation à vérifier.',
  po:'Bon de commande, si fourni', poShort:'Bon de commande', discount:'Escompte', latePenalty:'Pénalités de retard', conditions:'Conditions de facturation',
  selectClient:'Choisir un client', manualClient:'Saisie manuelle', otherDetails:'Autres coordonnées du client', clientName:'Nom du client', clientAddress:'Adresse du client',
  clientSiret:'SIRET du client', clientSiren:'SIREN du client', clientEmail:'E-mail du client',
  addService:'+ Ajouter une prestation', removeService:'Supprimer cette prestation', paid:'Payé', unpaid:'Non payé', unconfirmed:'À confirmer', declared:'À déclarer', declarationHelp:'Coché par défaut : tout encaissement réel se déclare à l’Urssaf. Décoche seulement une facture fictive, qui ne sera ni relancée ni comptée dans le chiffre d’affaires.', paidAt:'Date d’encaissement', paymentMethod:'Mode de paiement',
  namePlaceholder:'Ex. Création de site', descriptionPlaceholder:'Détail de la prestation',
  editPrompt:'Complète les informations puis crée la facture.', unsentPrompt:'Facture non envoyée : tu peux encore la modifier. Son numéro est conservé.', saved:'Facture enregistrée. Langue, paiement et déclaration restent modifiables.',
  invoiceOptions:'Options de la facture', billingDetails:'Coordonnées et conditions', tracking:'Suivi de la facture', internalNotes:'Notes internes', notes:'Notes',
  languageLabel:'Langue de la facture', languageHelp:'Les prestations et conditions personnalisées gardent le texte saisi.',
  manualRecovery:'Compléter les coordonnées sur cette facture', manualRecoveryHelp:'La fiche du contact ne sera pas modifiée.',
  sellerHelp:'Coordonnées à renseigner dans « Mes coordonnées de facturation »', ibanHelp:'IBAN à renseigner dans « Mes coordonnées de facturation »',
  imported:'Facture importée', importPrompt:'Reprends le numéro et les montants du PDF original.', importSaved:'Facture enregistrée. Paiement et déclaration restent modifiables.',
  importNumberHelp:'Numéro exact du document d’origine.', originalDownload:'Le téléchargement restitue le PDF original conservé.',
  paymentConfirm:'État du paiement à confirmer.', missingContact:'Fiche client introuvable', addressWarning:'Adresse du siège : vérifie qu’elle convient pour la facturation.',
  numberHelp:'Donné automatiquement à la création.',
  credit:'Avoir', cancelsInvoice:'Annule la facture n°', cancelsPart:'Annule en partie la facture n°', creditTotal:'Total de l’avoir', partialCredit:'Avoir partiel sur la facture', nothingToPay:'Rien à payer.',
};
const en: Record<keyof typeof fr, string> = {
  invoice:'Invoice', preview:'PREVIEW', replacesInvoice:'Cancels and replaces invoice no.', dated:'dated', number:'Invoice number', numberPrefix:'No.', from:'From', to:'Bill to',
  service:'Service', services:'Services', name:'Service name', description:'Description',
  quantity:'Quantity', quantityShort:'Qty', unitPrice:'Unit price in €', price:'Price', total:'Total',
  billingMode:'Billing mode', servicesMode:'Services', dailyMode:'Daily rate', mission:'Assignment', missionName:'Assignment name',
  days:'Number of days', daysShort:'Days', dailyRate:'Daily rate in € / day', dailyRateShort:'Rate / day',
  dailyHelp:'Number of days × daily rate. Fractions of a day are accepted, for example 0.5.',
  addMission:'+ Add an assignment', removeMission:'Remove this assignment',
  subtotal:'Total excl. VAT', amountDue:'Amount due', issueDate:'Invoice date', serviceDate:'Service date', dueDate:'Payment due date',
  customDueDate:'Custom date', dueSettingsHelp:'The suggested delay is set in Réglages, “Réglages des factures”.',
  dueHeading:'Due date', payment:'Payment', bankTransfer:'Payment by bank transfer', thanks:'Thank you for your business',
  exemption:'VAT not applicable, Article 293 B of the French General Tax Code.', missing:'To be completed', billingCheck:'Please confirm the billing details.',
  po:'Purchase order, if supplied', poShort:'Purchase order', discount:'Early payment discount', latePenalty:'Late payment interest', conditions:'Payment terms',
  selectClient:'Select a client', manualClient:'Manual entry', otherDetails:'Other client details', clientName:'Client name', clientAddress:'Client address',
  clientSiret:'Client SIRET', clientSiren:'Client SIREN', clientEmail:'Client email',
  addService:'+ Add a service', removeService:'Remove this service', paid:'Paid', unpaid:'Unpaid', unconfirmed:'To be confirmed', declared:'To declare', declarationHelp:'Ticked by default: every real payment is declared to the URSSAF. Untick only a fictive invoice, which is then neither chased nor counted as revenue.', paidAt:'Payment date', paymentMethod:'Payment method',
  namePlaceholder:'e.g. Website development', descriptionPlaceholder:'Service details',
  editPrompt:'Complete the details, then create the invoice.', unsentPrompt:'Invoice not sent yet: you can still edit it. Its number is kept.', saved:'Invoice saved. Language, payment and declaration status can be updated.',
  invoiceOptions:'Invoice options', billingDetails:'Billing details and terms', tracking:'Invoice tracking', internalNotes:'Internal notes', notes:'Notes',
  languageLabel:'Invoice language', languageHelp:'Services and custom payment terms keep the text entered.',
  manualRecovery:'Complete the billing details on this invoice', manualRecoveryHelp:'The contact record will not be changed.',
  sellerHelp:'Complete your details in “My billing details”', ibanHelp:'Complete your IBAN in “My billing details”',
  imported:'Imported invoice', importPrompt:'Copy the number and amounts from the original PDF.', importSaved:'Invoice saved. Payment and declaration status can be updated.',
  importNumberHelp:'Exact number on the original document.', originalDownload:'Downloading returns the original PDF stored.',
  paymentConfirm:'Payment status needs confirmation.', missingContact:'Client record not found', addressWarning:'Registered address: check it is suitable for billing.',
  numberHelp:'Assigned automatically on creation.',
  credit:'Credit note', cancelsInvoice:'Cancels invoice no.', cancelsPart:'Partially cancels invoice no.', creditTotal:'Credit total', partialCredit:'Partial credit on invoice', nothingToPay:'Nothing to pay.',
};
export const invoiceText = { fr, en };
/** The language a PDF made by the studio is printed in, read in its title. Null for a file made elsewhere. */
export function printedLanguage(pdf: string): InvoiceLanguage | null {
  const title = pdf.match(/\/Title \((\w+) /)?.[1];
  return title === fr.invoice ? 'fr' : title === en.invoice ? 'en' : null;
}
const englishTerms = {
  discountTerms:'No discount for early payment.',
  latePenalty:'Late payment interest: the applicable ECB refinancing rate plus 10 percentage points, accruing from the day after the due date.',
  recoveryTerms:'Fixed compensation for recovery costs: €40 for late payments between businesses.',
};
/** The default due date choice of the editor, named after the delay set in the settings. */
export function invoiceDueDelayText(days: number, language: InvoiceLanguage): string {
  if (days === 0) return language === 'en' ? 'On receipt' : 'À réception';
  return language === 'en' ? `In ${days} day${days > 1 ? 's' : ''}` : `À ${days} jour${days > 1 ? 's' : ''}`;
}
export function invoiceTermsText(data: Record<string,string>, language: InvoiceLanguage) {
  const result = { discountTerms:'', latePenalty:'', recoveryTerms:'' };
  for (const key of Object.keys(result) as (keyof typeof result)[]) {
    const value = data[key] || '';
    result[key] = value === invoiceTerms[key] || value === englishTerms[key]
      ? language === 'en' ? englishTerms[key] : invoiceTerms[key]
      : value;
  }
  return result;
}
export function invoiceDate(value: string | undefined, language: InvoiceLanguage): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return invoiceText[language].missing;
  const timestamp = Date.parse(value+'T12:00:00Z');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0,10) !== value) return invoiceText[language].missing;
  return language === 'fr' ? value.split('-').reverse().join('/') : new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'));
}
export function invoiceReplacementText(data: Record<string, string>, language: InvoiceLanguage): string {
  if (!data.replacesInvoiceNumber || !data.replacesInvoiceDate) return '';
  const t = invoiceText[language];
  return `${t.replacesInvoice} ${data.replacesInvoiceNumber} ${t.dated} ${invoiceDate(data.replacesInvoiceDate, language)}.`;
}
/** The one line of a credit note that does not cancel the whole price. */
export const partialCreditLine = (invoiceNumber: string, language: InvoiceLanguage) => `${invoiceText[language].partialCredit} ${invoiceNumber}`;
export const isPartialCredit = (data: Record<string, string>) => isCredit(data) && data.name === partialCreditLine(data.creditsInvoiceNumber, invoiceLanguage(data.language));
/** « Annule la facture n° INV010 du 07/12/2026. » A credit note names its invoice by number and date, and says that it cancels it. */
export function creditText(data: Record<string, string>, language: InvoiceLanguage): string {
  if (!isCredit(data)) return '';
  const t = invoiceText[language];
  return `${isPartialCredit(data) ? t.cancelsPart : t.cancelsInvoice} ${data.creditsInvoiceNumber} ${t.dated} ${invoiceDate(data.creditsInvoiceDate, language)}.`;
}
/** « Avoir AV001 du 25/12/2026 », beside the amount that it takes off the invoice. */
export const deductionText = (data: Record<string, string>, language: InvoiceLanguage): string => data.deductsCreditNumber
  ? `${invoiceText[language].credit} ${data.deductsCreditNumber} ${invoiceText[language].dated} ${invoiceDate(data.deductsCreditDate, language)}` : '';
export function invoiceQuantity(value: string, language: InvoiceLanguage): string {
  return new Intl.NumberFormat(language === 'en' ? 'en-GB' : 'fr-FR',{maximumFractionDigits:2}).format(Number(value.replace(',','.')));
}
