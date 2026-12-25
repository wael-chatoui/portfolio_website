import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { cancelledInvoiceIds, collectionState, collectionSummary, declarableRevenue, declaredPayments, dueCents, potentialRevenue } from '../src/lib/studio-collection';
import { creditLock, creditState, creditsOn, deductedBy, deductionProblem } from '../src/lib/studio-credit';
import { invoiceDigest } from '../src/lib/studio-invoice-digest';
import { projectRollup } from '../src/lib/studio-project-rollup';
import { csvValue, revenueRegister } from '../src/lib/studio-registers';
import { reminderMessage } from '../src/lib/studio-reminder';
import { revenueTotals } from '../src/lib/studio-revenue';
import { sameWork } from '../src/lib/studio-same-work';
import { parseFile, serializeFile } from '../src/lib/studio-format';
import { clean } from '../src/lib/studio';
import { declarationGaps } from '../src/lib/studio-urssaf';

// Fictional data only. A was paid at a wrong price, C cancels it, B bills the right price and deducts C.
type Rec = { id: string; kind: string; data: Record<string, string> };
const lines = (price: string) => JSON.stringify([{ name: 'Journée de travail', description: '', quantity: '1', unitPrice: price }]);
const invoice = (id: string, amount: string, data: Record<string, string> = {}): Rec => ({ id, kind: 'invoice', data: {
  invoiceNumber: id, name: 'Journée de travail', client: 'Atelier Nord', clientId: 'c-1', projectId: 'p-1', billingMode: 'daily', serviceDate: '2026-11-30', items: lines(amount), amount,
  issuedAt: '2026-12-01T10:00:00Z', issueDate: '2026-12-01', dueDate: '2026-12-31', status: 'Non payé', declared: 'yes', ...data } });
const credit = (id: string, on: Rec, amount: string, data: Record<string, string> = {}) => invoice(id, amount, { declared: '', projectId: '', dueDate: '', creditsInvoiceId: on.id, creditsInvoiceNumber: on.data.invoiceNumber, creditsInvoiceDate: on.data.issueDate, issuedAt: '2026-12-25T10:00:00Z', issueDate: '2026-12-25', ...data });
const deducts = (note: Rec) => ({ deductsCreditId: note.id, deductsCreditNumber: note.data.invoiceNumber, deductsCreditDate: note.data.issueDate, deductedAmount: note.data.amount });
const paid = (day: string) => ({ status: 'Payé', paidAt: day, paymentMethod: 'Virement' });
const euros = (records: Rec[], from: string, to: string) => declaredPayments(records, from, to).reduce((sum, item) => sum + item.cents, 0) / 100;

const A = invoice('INV010', '100.00', paid('2026-12-07'));
const C = credit('AV001', A, '100.00');
const B = invoice('INV012', '130.00', { issuedAt: '2026-12-24T10:00:00Z', issueDate: '2026-12-24', dueDate: '2027-01-23', ...deducts(C) });

describe('a credit note deducted from the next invoice', () => {
  test('the client owes the difference, and each euro counts once, on its day', () => {
    assert.equal(dueCents(B.data), 3000);
    assert.deepEqual([collectionSummary([A, C, B], '2026-12-25').toCollect, collectionSummary([A, C, B], '2026-12-25').toCollectCount], [3000, 1]);
    const all = [A, C, { ...B, data: { ...B.data, ...paid('2027-01-05') } }];
    assert.equal(euros(all, '2026-10-01', '2026-12-31'), 100);
    assert.equal(euros(all, '2027-01-01', '2027-03-31'), 30);
    assert.deepEqual(revenueTotals(all), { income: 13000, declared: 13000 });
    assert.equal(declarableRevenue(all, 'quarter', '2027-01-10').total, 3000);
    const register = revenueRegister(all, 2027);
    assert.equal(register.count, 1); assert.match(register.csv, /05\/01\/2027;INV012;Atelier Nord;Journée de travail;30,00/);
  });
  test('the project is billed the right price, for one day of work', () => {
    const { billedCents, collectedCents, computedDays, averagePerDayCents, undeclaredCount } = projectRollup('p-1', [A, C, { ...B, data: { ...B.data, ...paid('2027-01-05') } }], '', '2027-01-10');
    assert.deepEqual([billedCents, collectedCents, computedDays, averagePerDayCents, undeclaredCount], [13000, 13000, 1, 13000, 0]);
  });
  test('a credit note is neither a possible revenue nor an invoice out of the declaration', () => {
    const { total, count, undeclared } = potentialRevenue([A, C, B], 'quarter', '2026-12-25');
    assert.deepEqual([total, count, undeclared], [13000, 2, 0]);
    assert.equal(collectionState(C.data, '2026-12-25'), 'credit');
  });
  test('the reminder asks for what is left', () => assert.match(reminderMessage(B.data, '2027-02-10').body, /d’un montant de 30,00/));
  test('an equal credit note leaves nothing to claim', () => {
    const same = invoice('INV012', '100.00', { dueDate: '2026-12-20', ...deducts(C) });
    assert.equal(collectionState(same.data, '2026-12-25'), 'settled');
    const { toCollectCount, lateCount } = collectionSummary([A, C, same], '2026-12-25');
    assert.deepEqual([toCollectCount, lateCount], [0, 0]);
    assert.match(creditLock({ ...same.data, ...paid('2026-12-25') }, [])!, /Rien à encaisser/);
    assert.equal(collectionState({ ...same.data, unsent: 'yes' }, '2026-12-25'), 'unsent');
  });
});

describe('a credit note given back', () => {
  const march = invoice('INV003', '250.00', { issueDate: '2026-03-12', ...paid('2026-03-12') });
  const back = credit('AV001', march, '100.00', { issueDate: '2026-05-15', ...paid('2026-05-15') });
  test('it lowers the period of the original payment, as the URSSAF asks', () => {
    assert.equal(euros([march, back], '2026-01-01', '2026-03-31'), 150);
    assert.equal(euros([march, back], '2026-04-01', '2026-06-30'), 0);
    assert.deepEqual(declarationGaps([march, back], [{ from: '2026-01-01', to: '2026-03-31', cents: 25000, on: '2026-04-20' }]).map(gap => gap.now), [15000]);
    assert.equal(revenueTotals([march, back]).declared, 15000);
    assert.equal(potentialRevenue([march, back], 'year', '2026-06-01').total, 15000);
  });
  test('the register keeps both lines, each on its day, with a number that a spreadsheet can add', () => {
    const { csv, count } = revenueRegister([march, back], 2026);
    assert.equal(count, 2);
    assert.match(csv, /12\/03\/2026;INV003;Atelier Nord;Journée de travail;250,00/);
    assert.match(csv, /15\/05\/2026;AV001;Atelier Nord;Remboursement AV001, facture INV003 encaissée le 12\/03\/2026;-100,00;Virement/);
    assert.match(csv, /Total;;;;150,00/);
    assert.deepEqual([csvValue('-100,00'), csvValue('-1+2'), csvValue('=A1')], ['-100,00', '\'-1+2', '\'=A1']);
  });
  test('given back the next year, each register keeps its own line', () => {
    const later = credit('AV001', march, '250.00', paid('2027-01-08'));
    assert.match(revenueRegister([march, later], 2026).csv, /Total;;;;250,00/);
    assert.match(revenueRegister([march, later], 2027).csv, /Total;;;;-250,00/);
    assert.equal(euros([march, later], '2026-01-01', '2027-12-31'), 0);
  });
  test('two partial ones: 40 deducted, 60 given back', () => {
    const first = credit('AV001', A, '40.00'); const second = credit('AV002', A, '60.00', paid('2026-12-26'));
    const next = invoice('INV012', '130.00', { ...deducts(first), ...paid('2027-01-05') });
    assert.equal(euros([A, first, second, next], '2026-12-01', '2026-12-31'), 40);
    assert.equal(euros([A, first, second, next], '2027-01-01', '2027-01-31'), 90);
  });
});

describe('what credit notes change around them', () => {
  test('an invoice entirely cancelled no longer bills the same work; partly cancelled, it does', () => {
    const next = invoice('INV012', '130.00', { unsent: 'yes' });
    assert.deepEqual(sameWork(next, [A, next]).map(item => item.id), ['INV010']);
    assert.deepEqual(sameWork(next, [A, C, next]), []);
    assert.deepEqual(sameWork(next, [A, credit('AV001', A, '30.00'), next]).map(item => item.id), ['INV010']);
    assert.deepEqual([...cancelledInvoiceIds([A, C, B])], ['INV010']);
  });
  test('the state of a credit note follows its use, and a replaced invoice frees it', () => {
    const unsent = { ...C, data: { ...C.data, unsent: 'yes' } };
    assert.equal(creditState(unsent, [A, unsent]), 'unsent');
    assert.equal(creditState(C, [A, C]), 'open');
    assert.equal(creditState(C, [A, C, B]), 'deducted');
    assert.equal(creditState({ ...C, data: { ...C.data, ...paid('2026-12-26') } }, [A, C]), 'refunded');
    const correction = invoice('INV013', '140.00', { replacesInvoiceId: 'INV012' });
    assert.equal(deductedBy('AV001', [A, C, B, correction]), undefined);
    assert.deepEqual(creditsOn('INV010', [A, C, B]).map(item => item.id), ['AV001']);
  });
  test('a credit note is deducted once, from an invoice of the same client that is large enough', () => {
    const free = invoice('INV013', '130.00', { unsent: 'yes' });
    assert.equal(deductionProblem(free, C, [A, C, free]), null);
    assert.match(deductionProblem(free, C, [A, C, B, free])!, /déjà déduit de INV012/);
    assert.equal(deductionProblem(B, C, [A, C, B]), null);
    assert.match(deductionProblem(free, { ...C, data: { ...C.data, ...paid('2026-12-26') } }, [A, C])!, /remboursé/);
    assert.match(deductionProblem({ ...free, data: { ...free.data, clientId: 'c-2', client: 'Autre' } }, C, [A, C])!, /autre client/);
    assert.match(deductionProblem({ ...free, data: { ...free.data, amount: '99.99' } }, C, [A, C])!, /plus grand/);
    assert.match(deductionProblem({ ...free, data: { ...free.data, declared: '' } }, C, [A, C])!, /À déclarer/);
    assert.match(deductionProblem(free, A, [A])!, /introuvable/);
  });
  test('an invoice with a credit note stays paid and declared, and its payment before the refund', () => {
    const { data } = A;
    assert.equal(creditLock({ ...data, paidAt: '2026-12-10' }, [C]), null);
    for (const change of [{ status: 'Non payé', paidAt: '' }, { declared: '' }, { paymentUnconfirmed: 'yes' }] as Record<string, string>[]) assert.match(creditLock({ ...data, ...change }, [C])!, /elle reste payée/);
    const back = { ...C, data: { ...C.data, ...paid('2026-12-26') } };
    assert.match(creditLock({ ...data, paidAt: '2026-12-27' }, [back])!, /après le remboursement de AV001/);
    assert.match(creditLock({ ...B.data, declared: '' }, [])!, /déduit un avoir/);
  });
});

describe('files and seals', () => {
  test('the seal of an invoice without a credit note is the one made before they existed', () => {
    const data = { invoiceNumber: 'INV012', issueDate: '2026-12-07', serviceDate: '2026-11-30', dueDate: '2026-12-31', seller: 'Vendeur Test EI', sellerAddress: '1 rue du Test', sellerSiret: '12345678900011', client: 'Atelier Équinoxe', clientAddress: '3 place Neuve', clientSiret: '', items: JSON.stringify([{ name: 'Développement', description: 'Deux écrans', quantity: '1,5', unitPrice: '320' }]), amount: '480.00', taxRegime: 'franchise', status: 'Payé', notes: 'hors empreinte' };
    const sealed = 'f91fb68065bc1f9675f580dfdaed68fddb07a930fd3d188e4f3850af1c61ce42';
    assert.equal(invoiceDigest(data), sealed);
    assert.equal(invoiceDigest({ ...data, deductedAmount: '', creditsInvoiceNumber: '' }), sealed);
    for (const field of ['creditsInvoiceNumber', 'creditsInvoiceDate', 'deductsCreditNumber', 'deductsCreditDate', 'deductedAmount']) assert.notEqual(invoiceDigest({ ...data, [field]: 'x' }), sealed, field);
  });
  test('the seven fields survive a round trip, and wrong ones are refused', () => {
    for (const { data } of [C, B]) {
      const parsed = parseFile('invoice', serializeFile('invoice', { id: 'x', data }));
      assert.ok(parsed.ok); const read = clean('invoice', parsed.ok ? parsed.data : null)!;
      for (const [field, value] of Object.entries(data)) assert.equal(read[field], field.endsWith('Id') ? value.toLowerCase() : value, field);
    }
    assert.equal(clean('invoice', { name: 'x', deductedAmount: '12,345' }), null);
    assert.equal(clean('invoice', { name: 'x', creditsInvoiceDate: '07/12/2026' }), null);
  });
});
