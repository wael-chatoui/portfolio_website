import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { invoiceTerms, parisDate } from '../src/lib/studio-invoice-policy';
import { MemoryStore } from '../src/lib/studio-store-memory';
import { deleteRecord, exportBackup, getProfile, importBackup, listRecords, saveInvoicePdf, saveProfile, saveRecord, type Result } from '../src/lib/studio-service';

// Fictional data only.
const today = parisDate();
const shift = (days: number) => new Date(Date.parse(today + 'T12:00:00Z') + days * 86400000).toISOString().slice(0, 10);
const options = { wait: async () => {} };
type Rec = { id: string; base: string; data: Record<string, string> };
const lines = (price: string) => JSON.stringify([{ name: 'Journée de travail', description: 'Deux écrans', quantity: '1', unitPrice: price }]);
const draft = (amount: string, extra: Record<string, string> = {}) => ({ ...invoiceTerms, name: 'Journée de travail', billingMode: 'daily', issueDate: today, serviceDate: shift(-20), dueDate: shift(20), seller: 'Vendeur EI', sellerAddress: '1 rue Test', sellerSiret: '12345678900012', iban: 'FR7612345678901234567890123',
  client: 'Atelier Nord', clientAddress: '2 rue du Client', language: 'fr', items: lines(amount), amount, status: 'Non payé', declared: 'yes', ...extra });
const ok = (result: Result) => { assert.equal(result.status, 200, JSON.stringify(result.body)); return result.body.record as Rec; };
const refused = (result: Result, message: RegExp) => { assert.ok(result.status >= 400, JSON.stringify(result.body)); assert.match(String(result.body.error), message); };

async function setup() {
  let tick = 0;
  const store = new MemoryStore(() => new Date(Date.UTC(2026, 0, 1, 0, 0, tick++)).toISOString());
  assert.equal((await saveProfile(store, { name: 'Vendeur EI', registeredAddress: '9 rue Neuve', siret: '12345678900012', iban: 'FR7612345678901234567890123', invoiceSequence: '9' })).status, 200);
  const post = (rec: Rec, body: Record<string, unknown>) => saveRecord(store, { kind: 'invoice', id: rec.id, base: rec.base, data: { name: 'x' }, ...body }, options);
  const pdf = async (rec: Rec, pdfVersion = 2) => saveInvoicePdf(store, rec.id, new TextEncoder().encode(`%PDF-1.4\n${rec.id} ${rec.base}\n%%EOF`), { pdfVersion });
  // Two invoices are never made in the same millisecond: their order tells which one is the last.
  const issue = async (amount: string, extra: Record<string, string> = {}, more: Record<string, unknown> = {}) => {
    await new Promise(resolve => setTimeout(resolve, 2));
    return ok(await pdf(ok(await saveRecord(store, { kind: 'invoice', issue: true, data: draft(amount, extra), ...more }, options))));
  };
  const send = async (rec: Rec) => post(rec, { update: 'send', sentOn: today });
  const pay = (rec: Rec, paidAt = today) => post(rec, { update: 'payment', data: { name: 'x', status: 'Payé', paidAt, paymentMethod: 'Virement' } });
  const credit = (on: Rec, amount: string, more: Record<string, unknown> = {}) => saveRecord(store, { kind: 'invoice', issue: true, data: { name: 'Avoir', creditsInvoiceId: on.id, amount }, ...more }, options);
  const fresh = async (rec: Rec) => ((await listRecords(store)).body.records as Rec[]).find(item => item.id === rec.id)!;
  return { store, post, pdf, issue, send, pay, credit, fresh };
}

describe('the whole story: paid at a wrong price, credited, billed again', () => {
  test('AV001 cancels the invoice, the next one deducts it, and both are sealed when sent', async () => {
    const s = await setup();
    const wrong = await s.issue('100.00', { issueDate: shift(-5) });
    refused(await s.credit(wrong, '100.00'), /n’est pas payée : fais une rectificative/);
    const paid = ok(await s.pay(ok(await s.send(wrong)), shift(-3)));
    const right = await s.issue('130.00');
    const before = (await getProfile(s.store)).body.profile as Record<string, string>;
    const note = ok(await s.credit(paid, '100.00'));
    assert.deepEqual([note.data.invoiceNumber, note.data.amount, note.data.items, note.data.creditsInvoiceNumber, note.data.creditsInvoiceDate, note.data.issueDate], ['AV001', '100.00', paid.data.items, 'INV010', shift(-5), today]);
    assert.deepEqual([note.data.unsent, note.data.declared, note.data.status, note.data.sellerAddress, note.data.client, note.data.dueDate, note.data.iban], ['yes', '', 'Non payé', '9 rue Neuve', 'Atelier Nord', '', '']);
    const after = (await getProfile(s.store)).body.profile as Record<string, string>;
    assert.deepEqual([after.invoiceSequence, after.invoiceLastNumber], [before.invoiceSequence, before.invoiceLastNumber]);
    assert.equal((await listRecords(s.store)).body.nextInvoiceNumber, 'INV012');

    // The PDF made before the deduction no longer says the right thing: the invoice cannot be sent with it.
    const net = ok(await s.post(right, { update: 'deduct', creditId: note.id }));
    assert.deepEqual([net.data.amount, net.data.deductedAmount, net.data.deductsCreditNumber, net.data.deductsCreditDate], ['130.00', '100.00', 'AV001', today]);
    refused(await s.send(net), /Le PDF à jour n’est pas dans Google Drive/);
    refused(await s.pdf(net, 1), /Recharge la page/);
    refused(await s.pdf(note, 1), /Recharge la page/);
    const sent = ok(await s.send(ok(await s.pdf(net))));
    assert.equal(sent.data.unsent, '');
    assert.equal(ok(await s.send(ok(await s.pdf(note)))).data.unsent, '');
    assert.equal((await listRecords(s.store)).body.records instanceof Array && ((await listRecords(s.store)).body.records as { problem?: string }[]).some(item => item.problem), false);
    refused(await s.post(await s.fresh(sent), { update: 'deduct', creditId: '' }), /a été envoyée/);
  });
  test('sent twice, the creation gives one credit note', async () => {
    const s = await setup();
    const paid = ok(await s.pay(await s.issue('100.00')));
    const newId = '3b9f0c1e-0000-4000-8000-0000000000aa';
    const [first, again] = [ok(await s.credit(paid, '60.00', { newId })), ok(await s.credit(paid, '60.00', { newId }))];
    assert.deepEqual([first.id, first.data.invoiceNumber], [again.id, again.data.invoiceNumber]);
  });
});

describe('how much, and on what', () => {
  test('never more than the money received, in one or several times', async () => {
    const s = await setup();
    const paid = ok(await s.pay(await s.issue('100.00')));
    for (const amount of ['0', '100.01', '', 'douze']) refused(await s.credit(paid, amount), /entre 0,01 € et 100,00|Vérifie/);
    const first = ok(await s.credit(paid, '40.00'));
    assert.deepEqual(JSON.parse(first.data.items), [{ name: 'Avoir partiel sur la facture INV010', description: '', quantity: '1', unitPrice: '40.00' }]);
    refused(await s.credit(paid, '60.01'), /60,00/);
    assert.equal(ok(await s.credit(paid, '60.00')).data.invoiceNumber, 'AV002');
    refused(await s.credit(paid, '0.01'), /déjà entièrement annulée/);
  });
  test('an invoice that deducted a credit note can only give back what was really paid for it', async () => {
    const s = await setup();
    const note = ok(await s.credit(ok(await s.pay(await s.issue('100.00'))), '100.00'));
    const net = ok(await s.pay(ok(await s.pdf(ok(await s.post(await s.issue('130.00'), { update: 'deduct', creditId: note.id }))))));
    refused(await s.credit(net, '130.00'), /30,00/);
    assert.equal(ok(await s.credit(net, '30.00')).data.name, 'Avoir partiel sur la facture INV011');
  });
  test('not on an unconfirmed payment, a fictive invoice or another credit note', async () => {
    const s = await setup();
    const fictive = ok(await s.post(ok(await s.pay(await s.issue('100.00'))), { update: 'declaration', data: { name: 'x', declared: '' } }));
    refused(await s.credit(fictive, '100.00'), /Coche d’abord/);
    const note = ok(await s.credit(ok(await s.post(fictive, { update: 'declaration', data: { name: 'x', declared: 'yes' } })), '100.00'));
    refused(await s.credit(note, '1.00'), /ne s’annule pas par un autre avoir/);
    refused(await s.credit({ ...note, id: '3b9f0c1e-0000-4000-8000-0000000000ff' }, '1.00'), /introuvable/);
  });
});

describe('what no longer moves', () => {
  test('a credit note is only sent, given back or deleted', async () => {
    const s = await setup();
    const note = ok(await s.credit(ok(await s.pay(await s.issue('100.00'))), '100.00'));
    for (const body of [{ update: 'edit', data: draft('90.00') }, { update: 'declaration', data: { name: 'x', declared: 'yes' } }, { update: 'meta', data: { name: 'x', notes: 'n' } }, { issue: true, data: { name: 'x', language: 'en' } }, { update: 'deduct', creditId: note.id }]) refused(await s.post(note, body), /Un avoir ne se modifie pas/);
  });
  test('its invoice stays paid and declared, its payment before the refund', async () => {
    const s = await setup();
    const paid = ok(await s.pay(await s.issue('100.00', { issueDate: shift(-9) }), shift(-6)));
    const note = ok(await s.credit(paid, '100.00'));
    const unpay = { update: 'payment', data: { name: 'x', status: 'Non payé' } };
    refused(await s.post(paid, unpay), /elle reste payée/);
    refused(await s.post(paid, { update: 'declaration', data: { name: 'x', declared: '' } }), /elle reste payée/);
    refused(await s.post(paid, { issue: true, data: { name: 'x', status: 'Non payé' } }), /elle reste payée/);
    refused(await s.pay(note, shift(-7)), /Choisis un jour entre/);
    refused(await s.pay(note, shift(1)), /Choisis un jour|futur/);
    const back = ok(await s.pay(note, shift(-4)));
    assert.deepEqual([back.data.status, back.data.paidAt, back.data.unsent], ['Payé', shift(-4), 'yes']);
    refused(await s.pay(paid, shift(-3)), /après le remboursement de AV001/);
    const kept = ok(await s.post(back, unpay));
    assert.deepEqual([kept.data.status, kept.data.paidAt], ['Non payé', '']);
  });
  test('a deduction holds the invoice that carries it, until it is taken back', async () => {
    const s = await setup();
    const note = ok(await s.credit(ok(await s.pay(await s.issue('100.00'))), '100.00'));
    const net = ok(await s.post(await s.issue('130.00'), { update: 'deduct', creditId: note.id }));
    refused(await s.pay(note), /déduit de INV011/);
    refused(await s.post(net, { update: 'declaration', data: { name: 'x', declared: '' } }), /déduit un avoir/);
    refused(await s.post(net, { update: 'edit', data: draft('99.00', { unsent: 'yes' }) }), /plus grand que cette facture\. Annule tes modifications, retire l’avoir AV001/);
    refused(await s.post(net, { update: 'edit', data: draft('130.00', { unsent: 'yes', client: 'Autre' }) }), /autre client/);
    const edited = ok(await s.post(net, { update: 'edit', data: draft('140.00', { unsent: 'yes', deductedAmount: '1.00' }) }));
    assert.deepEqual([edited.data.amount, edited.data.deductedAmount], ['140.00', '100.00']);
    const other = await s.issue('150.00');
    refused(await s.post(other, { update: 'deduct', creditId: note.id }), /déjà déduit de INV011/);
    assert.equal(ok(await s.post(edited, { update: 'deduct', creditId: '' })).data.deductsCreditId, '');
    assert.equal(ok(await s.post(other, { update: 'deduct', creditId: note.id })).data.deductedAmount, '100.00');
  });
  test('an invoice entirely settled by a credit note has nothing to collect', async () => {
    const s = await setup();
    const note = ok(await s.credit(ok(await s.pay(await s.issue('100.00'))), '100.00'));
    const settled = ok(await s.send(ok(await s.pdf(ok(await s.post(await s.issue('100.00'), { update: 'deduct', creditId: note.id }))))));
    refused(await s.pay(settled), /Rien à encaisser/);
  });
});

describe('what an old or a damaged file lacks', () => {
  test('an import without the address of its client is credited with the one of the contact', async () => {
    const s = await setup();
    const sourcePdf = Buffer.from('%PDF-1.4\noriginal\n%%EOF').toString('base64');
    const old = ok(await saveRecord(s.store, { kind: 'invoice', issue: true, data: { name: 'Ancienne', historical: 'yes', invoiceNumber: 'INV003', issueDate: shift(-30), client: 'Client Ancien', amount: '80.00', status: 'Payé', paidAt: shift(-10), declared: 'yes', sourcePdf } }, options));
    refused(await s.credit(old, '80.00'), /L’adresse du client manque sur INV003\. Écris-la dans la fiche contact de « Client Ancien »/);
    ok(await saveRecord(s.store, { kind: 'contact', data: { name: 'Client Ancien', billingAddress: '5 rue Retrouvée' } }, options));
    const note = ok(await s.credit(old, '80.00'));
    assert.deepEqual([note.data.invoiceNumber, note.data.clientAddress], ['AV001', '5 rue Retrouvée']);
  });
  test('while a credit note cannot be read, no other one is made and no payment is taken back', async () => {
    const s = await setup();
    const paid = ok(await s.pay(await s.issue('100.00')));
    s.store.putFile('invoice', 'AV001.md', '---\nid: 3b9f0c1e-0000-4000-8000-0000000000bb\namount: douze\ncreditsInvoiceId: ' + paid.id + '\n---\n');
    refused(await s.credit(paid, '100.00'), /L’avoir AV001 est illisible/);
    refused(await s.post(paid, { update: 'payment', data: { name: 'x', status: 'Non payé' } }), /illisible/);
    refused(await s.post(paid, { update: 'declaration', data: { name: 'x', declared: '' } }), /illisible/);
    ok(await s.pay(paid, shift(-1)));
    assert.equal(ok(await s.post(await s.issue('50.00'), { update: 'declaration', data: { name: 'x', declared: '' } })).data.declared, '', 'an unpaid invoice has no credit note');
  });
});

describe('numbers and deletion, series by series', () => {
  test('the last credit note is deleted while unsent and unused; the counter of the invoices never moves', async () => {
    const s = await setup();
    const paid = ok(await s.pay(await s.issue('100.00')));
    const first = ok(await s.credit(paid, '40.00')); const second = ok(await s.credit(paid, '60.00'));
    const remove = async (rec: Rec) => deleteRecord(s.store, { id: rec.id, base: (await s.fresh(rec)).base });
    refused(await remove(first), /Seul le dernier avoir/);
    const invoice = await s.issue('130.00');
    const net = ok(await s.post(invoice, { update: 'deduct', creditId: second.id }));
    refused(await remove(second), /déduit de INV011 : retire-le/);
    ok(await s.post(net, { update: 'deduct', creditId: '' }));
    assert.equal((await remove(second)).status, 200);
    assert.equal(ok(await s.credit(paid, '10.00')).data.invoiceNumber, 'AV002');
    assert.equal((await listRecords(s.store)).body.nextInvoiceNumber, 'INV012');
    assert.equal((await remove(invoice)).status, 200, 'the last invoice can still go, though a credit note was made after it');
    assert.equal((await s.issue('10.00')).data.invoiceNumber, 'INV011');
  });
  test('an invoice may be dated before the last credit note', async () => {
    const s = await setup();
    const paid = ok(await s.pay(await s.issue('100.00', { issueDate: shift(-5) }), shift(-2)));
    ok(await s.credit(paid, '100.00'));
    const next = await s.issue('130.00', { issueDate: shift(-1) });
    assert.equal(ok(await s.post(next, { update: 'edit', data: draft('130.00', { unsent: 'yes', issueDate: shift(-2) }) })).data.issueDate, shift(-2));
  });
  test('a correction is not deleted once the credit note of its original was used elsewhere', async () => {
    const s = await setup();
    const note = ok(await s.credit(ok(await s.pay(await s.issue('100.00'))), '100.00'));
    const sent = ok(await s.send(ok(await s.pdf(ok(await s.post(await s.issue('130.00'), { update: 'deduct', creditId: note.id }))))));
    const other = await s.issue('150.00');
    const correction = await s.issue('140.00', { replacesInvoiceId: sent.id }, { confirmUnpaid: true });
    const remove = async () => deleteRecord(s.store, { id: correction.id, base: (await s.fresh(correction)).base });
    const elsewhere = ok(await s.post(other, { update: 'deduct', creditId: note.id }));
    refused(await remove(), /INV011 compterait de nouveau avec l’avoir AV001, déjà déduit de INV012/);
    ok(await s.post(elsewhere, { update: 'deduct', creditId: '' }));
    const back = ok(await s.pay(note));
    refused(await remove(), /déjà remboursé/);
    ok(await s.post(back, { update: 'payment', data: { name: 'x', status: 'Non payé' } }));
    assert.equal((await remove()).status, 200);
    refused(await s.pay(await s.fresh(note)), /déduit de INV011/);
  });
  test('a correction of an invoice that deducts frees the credit note', async () => {
    const s = await setup();
    const note = ok(await s.credit(ok(await s.pay(await s.issue('100.00'))), '100.00'));
    const sent = ok(await s.send(ok(await s.pdf(ok(await s.post(await s.issue('130.00'), { update: 'deduct', creditId: note.id }))))));
    const correction = ok(await saveRecord(s.store, { kind: 'invoice', issue: true, confirmUnpaid: true, data: draft('140.00', { replacesInvoiceId: sent.id }) }, options));
    assert.equal(correction.data.deductsCreditId, '');
    assert.equal(ok(await s.post(correction, { update: 'deduct', creditId: note.id })).data.deductedAmount, '100.00');
  });
});

describe('backup', () => {
  test('the whole story comes back the same, and a broken link is refused', async () => {
    const s = await setup();
    const note = ok(await s.credit(ok(await s.pay(await s.issue('100.00'))), '100.00'));
    ok(await s.post(await s.issue('130.00'), { update: 'deduct', creditId: note.id }));
    const backup = (await exportBackup(s.store)).body as { records: { id: string; kind: string; data: Record<string, string> }[] };
    const restore = (body: unknown) => importBackup(new MemoryStore(), JSON.stringify(body));
    assert.equal((await restore(backup)).status, 200);
    const change = (match: (data: Record<string, string>) => boolean, data: Record<string, string>) => ({ ...backup, records: backup.records.map(record => match(record.data) ? { ...record, data: { ...record.data, ...data } } : record) });
    for (const broken of [
      { ...backup, records: backup.records.filter(record => record.data.invoiceNumber !== 'INV010') },
      { ...backup, records: backup.records.filter(record => record.data.invoiceNumber !== 'AV001') },
      change(data => data.invoiceNumber === 'INV011', { deductedAmount: '90.00' }),
      change(data => data.invoiceNumber === 'INV010', { status: 'Non payé', paidAt: '' }),
      change(data => data.invoiceNumber === 'AV001', { status: 'Payé', paidAt: today }),
    ]) refused(await restore(broken), /Lien d’avoir invalide/);
  });
});
