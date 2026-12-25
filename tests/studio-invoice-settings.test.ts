import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { clean } from '../src/lib/studio';
import { parseFile, serializeFile } from '../src/lib/studio-format';
import { invoiceDueDelayText, printedLanguage } from '../src/lib/studio-invoice-i18n';
import { invoiceDigest } from '../src/lib/studio-invoice-digest';
import { invoiceIssueProblem, invoiceTerms, parisDate, dueDateAfter } from '../src/lib/studio-invoice-policy';
import { createInvoicePdf } from '../src/lib/studio-invoice-pdf';
import { invoiceSettings, invoiceSettingsProblem } from '../src/lib/studio-invoice-settings';
import { billingProfileId, editableInvoice, newImportedInvoice, newInvoice, newRectifyingInvoice } from '../src/lib/studio-profile';
import { MemoryStore } from '../src/lib/studio-store-memory';
import { getProfile, listRecords, saveInvoicePdf, saveProfile, saveRecord } from '../src/lib/studio-service';

// Fictional data only.
const today = parisDate();
const font = new Uint8Array(readFileSync(new URL('../public/fonts/noto-sans-regular.ttf', import.meta.url)));
const profile = { name: 'Vendeur EI', registeredAddress: '1 rue Test, 75000 Ville', siret: '12345678900012', iban: 'FR7612345678901234567890123' };
const custom = {
  invoiceDueDays: '15', invoiceBillingMode: 'services', invoiceLanguage: 'en', invoicePaymentLine: 'Virement, avec le numéro de facture en référence',
  invoiceThanks: 'À bientôt', invoiceDiscountTerms: 'Escompte de 1 % à 8 jours.', invoiceLatePenalty: 'Pénalités de retard : 12 % par an.',
  invoiceRecoveryTerms: 'Frais de recouvrement : 40 euros.',
};
const issued = {
  ...invoiceTerms, name: 'Mission', invoiceNumber: 'INV001', issuedAt: '2026-01-05T10:00:00.000Z', issueDate: '2026-01-05', serviceDate: '2026-01-05', dueDate: '2026-02-04',
  seller: 'Vendeur EI', sellerAddress: '1 rue Test', sellerSiret: '12345678900012', iban: profile.iban, client: 'Client Test', clientAddress: '2 rue Exemple',
  paymentTerms: 'Paiement par virement bancaire', items: '[{"name":"Jour","description":"","quantity":"2","unitPrice":"100"}]', amount: '200.00', unsent: 'yes',
};
/** The PDF without the parts that change at every generation (date of creation and file identifier). */
const pdfText = (data: Record<string, string>, preview = false) => Buffer.from(createInvoicePdf(data, font, { preview })).toString('latin1')
  .replace(/\/CreationDate \(.*?\)/, '').replace(/\/ID \[.*?\]/, '');
const streams = (pdf: string) => [...pdf.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].map(match => { try { return inflateSync(Buffer.from(match[1], 'latin1')).toString('latin1'); } catch { return ''; } });

describe('invoice settings', () => {
  test('without any setting a new invoice is the same as before', () => {
    const invoice = newInvoice(profile);
    assert.equal(invoice.dueDate, dueDateAfter(today, 30));
    assert.equal(invoice.billingMode, 'daily');
    assert.equal(invoice.language, 'fr');
    for (const key of ['discountTerms', 'latePenalty', 'recoveryTerms'] as const) assert.equal(invoice[key], invoiceTerms[key]);
    assert.equal(invoice.paymentLine, '');
    assert.equal(invoice.thanks, '');
    assert.equal(newInvoice(null).dueDate, dueDateAfter(today, 30));
  });

  test('a new invoice follows the settings, and 0 days means on receipt', () => {
    const invoice = newInvoice({ ...profile, ...custom });
    assert.equal(invoice.dueDate, dueDateAfter(today, 15));
    assert.equal(invoice.billingMode, 'services');
    assert.equal(invoice.language, 'en');
    assert.equal(invoice.discountTerms, custom.invoiceDiscountTerms);
    assert.equal(invoice.latePenalty, custom.invoiceLatePenalty);
    assert.equal(invoice.recoveryTerms, custom.invoiceRecoveryTerms);
    assert.equal(invoice.paymentLine, custom.invoicePaymentLine);
    assert.equal(invoice.thanks, custom.invoiceThanks);
    assert.equal(newInvoice({ invoiceDueDays: '0' }).dueDate, today);
    assert.equal(invoiceDueDelayText(0, 'fr'), 'À réception');
    assert.equal(invoiceDueDelayText(15, 'fr'), 'À 15 jours');
    assert.equal(invoiceDueDelayText(30, 'en'), 'In 30 days');
  });

  test('more than 60 days is refused, and a value edited by hand is ignored', () => {
    assert.equal(invoiceSettingsProblem({ invoiceDueDays: '60' }), null);
    assert.match(invoiceSettingsProblem({ invoiceDueDays: '61' })!.message, /plafond légal.*L441-10/);
    for (const days of ['-1', '12,5', 'trente']) assert.ok(invoiceSettingsProblem({ invoiceDueDays: days }), days);
    assert.equal(clean('contact', { ...profile, invoiceDueDays: '90' }), null);
    assert.equal(invoiceSettings({ invoiceDueDays: '90' }).dueDays, 30);
  });

  test('the compulsory mentions cannot be emptied', () => {
    const settings = invoiceSettings({ invoiceLatePenalty: '   ', invoiceRecoveryTerms: '', invoiceDiscountTerms: '' });
    for (const key of ['discountTerms', 'latePenalty', 'recoveryTerms'] as const) assert.equal(settings[key], invoiceTerms[key]);
    assert.ok(invoiceSettingsProblem({ invoiceLatePenalty: 'Aucune.' }));
    assert.ok(invoiceSettingsProblem({ invoiceRecoveryTerms: 'Indemnité de 400 €.' }));
    assert.equal(invoiceSettings({ invoiceRecoveryTerms: 'Rien.' }).recoveryTerms, invoiceTerms.recoveryTerms);
    assert.equal(invoiceIssueProblem(editableInvoice({ ...issued, issuedAt: '', latePenalty: '', recoveryTerms: '' }, { ...profile, invoiceLatePenalty: '' })), null);
  });

  test('the settings are written in Profil.md and read back', () => {
    const data = clean('contact', { ...profile, ...custom, role: 'billing-profile' })!;
    const file = serializeFile('profile', { id: billingProfileId, data });
    assert.match(file, /^invoiceDueDays: 15$/m);
    const read = parseFile('profile', file);
    assert.ok(read.ok);
    for (const [key, value] of Object.entries(custom)) assert.equal(read.data[key], value, key);
  });

  test('an imported original does not take the settings of the new invoices', () => {
    const invoice = newImportedInvoice({ ...profile, ...custom });
    assert.equal(invoice.language, 'fr');
    assert.equal(invoice.thanks, '');
    assert.equal(invoice.latePenalty, invoiceTerms.latePenalty);
    assert.equal(invoice.sellerSiret, profile.siret);
    assert.equal(invoice.dueDate, '');
  });

  test('a rectifying draft keeps the wording of its original, and takes the delay of the settings without a due date', () => {
    const corrected = newRectifyingInvoice('o', { ...issued, thanks: 'Merci', dueDate: '' }, { ...profile, ...custom });
    assert.equal(corrected.thanks, 'Merci');
    assert.equal(corrected.latePenalty, invoiceTerms.latePenalty);
    assert.equal(corrected.dueDate, dueDateAfter(today, 15));
  });
});

describe('a draft with empty fields', () => {
  test('falls back to the profile and the settings, and can be created', () => {
    // What a file written by hand gives once clean() has added every absent field as an empty string.
    const draft = clean('invoice', { name: 'Mission', client: 'Client Test', clientAddress: '2 rue Exemple', serviceDate: today, items: issued.items, amount: '200.00', taxRegime: '' })!;
    assert.equal(draft.sellerAddress, '');
    const editable = editableInvoice(draft, { ...profile, invoiceThanks: 'À bientôt' });
    assert.equal(editable.sellerAddress, profile.registeredAddress);
    assert.equal(editable.sellerSiret, profile.siret);
    assert.equal(editable.iban, profile.iban);
    assert.equal(editable.paymentTerms, 'Paiement par virement bancaire');
    assert.equal(editable.thanks, 'À bientôt');
    assert.equal(editable.language, 'fr');
    assert.equal(invoiceIssueProblem(editable), null);
    // An unticked « À déclarer » is a choice, not a missing value.
    assert.equal(editable.declared, '');
  });

  test('keeps what was written in it', () => {
    const editable = editableInvoice({ name: 'Mission', iban: 'FR00', language: 'fr', dueDate: '2026-03-01' }, { ...profile, ...custom });
    assert.equal(editable.iban, 'FR00');
    assert.equal(editable.language, 'fr');
    assert.equal(editable.dueDate, '2026-03-01');
    assert.equal(editable.dueDateMode, 'custom');
  });
});

describe('a created invoice never changes', () => {
  test('neither its data, its fingerprint nor its PDF', () => {
    const before = { digest: invoiceDigest(issued), pdf: pdfText(issued) };
    const after = editableInvoice(issued, { ...profile, ...custom });
    assert.strictEqual(after, issued);
    assert.equal(invoiceDigest(after), before.digest);
    assert.equal(pdfText(after), before.pdf);
  });

  test('saving the settings leaves the recorded invoice and its fingerprints alone', async () => {
    const store = new MemoryStore();
    assert.equal((await saveProfile(store, { ...profile, invoiceSequence: '3' })).status, 200);
    const draft = { ...newInvoice(profile), name: 'Mission', serviceDate: today, client: 'Client Test', clientAddress: '2 rue Exemple', items: issued.items, amount: '200.00' };
    const created = await saveRecord(store, { kind: 'invoice', issue: true, data: draft }, { wait: async () => {} });
    assert.equal(created.status, 200, JSON.stringify(created.body));
    const id = (created.body.record as { id: string }).id;
    assert.equal((await saveInvoicePdf(store, id, new TextEncoder().encode('%PDF-1.4\nun\n%%EOF'))).status, 200);
    const records = async () => (await listRecords(store)).body.records as { data: Record<string, string> }[];
    const stored = structuredClone((await records())[0].data);
    const { base } = (await getProfile(store)).body as { base: string };
    const current = (await getProfile(store)).body.profile as Record<string, string>;
    assert.equal((await saveProfile(store, { ...current, ...custom, base })).status, 200);
    const now = (await records())[0].data;
    assert.deepEqual(now, stored);
    assert.equal(invoiceDigest(now), stored.pdfDigest);
  });
});

describe('preview', () => {
  test('is the same PDF as the invoice, with a mark added on each page', () => {
    const data = { ...issued, ...{ paymentLine: custom.invoicePaymentLine, thanks: custom.invoiceThanks } };
    const real = streams(pdfText(data)).filter(stream => stream.includes('BT'));
    const preview = streams(pdfText(data, true)).filter(stream => stream.includes('BT'));
    assert.equal(preview.length, real.length);
    real.forEach((page, index) => {
      // Every instruction of the invoice is there, in order; the mark comes after.
      assert.ok(preview[index].startsWith(page.trimEnd()));
      assert.ok(preview[index].length > page.length);
    });
  });

  test('accepts a form still incomplete', () => {
    assert.ok(createInvoicePdf({ ...newInvoice(null), items: '' }, font, { preview: true }).byteLength > 1000);
  });
});

describe('the archived PDF of a sent invoice', () => {
  test('says the language it was printed in, so that a copy is made only when the language was changed', () => {
    assert.equal(printedLanguage(pdfText(issued)), 'fr');
    assert.equal(printedLanguage(pdfText({ ...issued, language: 'en' })), 'en');
  });
  test('a file made elsewhere is given as it is', () => assert.equal(printedLanguage('%PDF-1.4 /Title (Scan 12)'), null));
});
