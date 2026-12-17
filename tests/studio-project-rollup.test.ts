import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysText, euros, parseWorkedDays, projectGainsSection, projectRollup, type RollupInvoice } from '../src/lib/studio-project-rollup';

const project = '1a2b3c4d-1111-4111-8111-111111111111';
const daily = (id: string, quantity: string, extra: Record<string, string> = {}): RollupInvoice => ({ id, data: { name: 'Mission', invoiceNumber: 'INV' + id, issueDate: '2026-11-0' + id, issuedAt: '2026-11-0' + id + 'T10:00:00.000Z', dueDate: '2026-12-01', declared: 'yes', billingMode: 'daily', projectId: project, items: JSON.stringify([{ name: 'Jour', description: '', quantity, unitPrice: '100' }]), amount: (Number(quantity.replace(',', '.')) * 100).toFixed(2), status: 'Non payé', ...extra } });

test('billed, collected, days and average per day', () => {
  const invoices = [daily('1', '3', { status: 'Payé', paidAt: '2026-11-20' }), daily('2', '1,5'), daily('3', '2', { billingMode: 'services' })];
  const rollup = projectRollup(project, invoices, '', '2026-11-30');
  assert.equal(rollup.billedCents, 30000 + 15000 + 20000);
  assert.equal(rollup.collectedCents, 30000);
  assert.equal(rollup.billedCount, 3);
  assert.equal(rollup.computedDays, 4.5);
  assert.equal(rollup.correctedDays, null);
  assert.equal(rollup.keptDays, 4.5);
  assert.equal(rollup.averagePerDayCents, Math.round(65000 / 4.5));
  assert.deepEqual(rollup.invoices.map(item => item.status).sort(), ['due', 'due', 'paid']);
  assert.equal(rollup.invoices.length, 3);
});
test('services lines bring money but no days', () => {
  const rollup = projectRollup(project, [daily('1', '2', { billingMode: 'services' })], '', '2026-11-30');
  assert.equal(rollup.billedCents, 20000);
  assert.equal(rollup.computedDays, 0);
  assert.equal(rollup.averagePerDayCents, null);
});
test('superseded invoices are listed but ignored, the rectifying one counts', () => {
  const original = daily('1', '3');
  const rectifying = daily('2', '2', { replacesInvoiceId: original.id, replacesInvoiceNumber: 'INV1', replacesInvoiceDate: '2026-11-01' });
  const rollup = projectRollup(project, [original, rectifying], '', '2026-11-30');
  assert.equal(rollup.billedCents, 20000);
  assert.equal(rollup.computedDays, 2);
  assert.equal(rollup.invoices.find(item => item.id === original.id)?.status, 'superseded');
  assert.equal(rollup.invoices.find(item => item.id === original.id)?.counted, false);
});
test('drafts, fictive and unsent invoices are not billed; an unsent one already paid is', () => {
  const draft = daily('1', '1'); delete draft.data.issuedAt;
  const fictive = daily('2', '1', { declared: '' });
  const unsent = daily('3', '1', { unsent: 'yes' });
  const paidUnsent = daily('4', '1', { unsent: 'yes', status: 'Payé' });
  const rollup = projectRollup(project, [draft, fictive, unsent, paidUnsent], '', '2026-11-30');
  assert.equal(rollup.billedCents, 10000);
  assert.equal(rollup.collectedCents, 10000);
  assert.equal(rollup.computedDays, 1);
  assert.deepEqual(rollup.invoices.map(item => [item.id, item.status, item.counted]).sort(), [['1', 'draft', false], ['2', 'fictive', false], ['3', 'unsent', false], ['4', 'paid', true]]);
});
test('other projects and unlinked invoices are ignored', () => {
  const other = daily('1', '1', { projectId: 'autre' });
  const unlinked = daily('2', '1'); delete unlinked.data.projectId;
  assert.equal(projectRollup(project, [other, unlinked], '').invoices.length, 0);
  assert.equal(projectRollup('', [unlinked], '').invoices.length, 0);
});
test('tempsCorrige is the only source of the correction and overrides the computed days', () => {
  const invoices = [daily('1', '3')];
  const rollup = projectRollup(project, invoices, '20', '2026-11-30');
  assert.equal(rollup.computedDays, 3);
  assert.equal(rollup.correctedDays, 20);
  assert.equal(rollup.keptDays, 20);
  assert.equal(rollup.averagePerDayCents, 1500);
  assert.equal(projectRollup(project, invoices, '0', '2026-11-30').averagePerDayCents, null);
  assert.equal(projectRollup(project, invoices, 'abc', '2026-11-30').correctedDays, null);
  assert.equal(parseWorkedDays('2,5'), 2.5);
  assert.equal(parseWorkedDays('-1'), null);
  assert.equal(parseWorkedDays(''), null);
});
test('late invoices are shown as late', () => {
  assert.equal(projectRollup(project, [daily('1', '1')], '', '2027-01-15').invoices[0].status, 'late');
});
test('the text written in the project file', () => {
  const invoices = [daily('1', '3', { status: 'Payé' }), daily('2', '1')];
  const text = projectGainsSection(projectRollup(project, invoices, '', '2026-11-30'));
  assert.equal(text, '<!-- auto -->\nFacturé : 400,00 € (2 factures) · Encaissé : 300,00 € · Temps : 4 jours (calculé depuis les lignes de facture) · Moyenne : 100,00 € par jour\n<!-- /auto -->');
  const corrected = projectGainsSection(projectRollup(project, invoices, '5,5', '2026-11-30'));
  assert.ok(corrected.endsWith('Temps retenu : 5,5 jours (corrigé à la main, clé `tempsCorrige`)'));
  assert.equal(euros(126000), '1 260,00 €');
  assert.equal(euros(5), '0,05 €');
  assert.equal(daysText(1), '1 jour');
  assert.equal(daysText(1.5), '1,5 jour');
  assert.equal(projectGainsSection(projectRollup(project, [], '', '2026-11-30')).split('\n')[1], 'Facturé : 0,00 € (0 facture) · Encaissé : 0,00 € · Temps : 0 jour (calculé depuis les lignes de facture)');
});

test('undeclared invoices are reported apart, and older lines named by the day give days', () => {
  const old = daily('1', '3', { billingMode: '', items: JSON.stringify([{ name: 'Journée de travail', description: '', quantity: '3', unitPrice: '100' }, { name: 'Semaine de travail', description: '', quantity: '2', unitPrice: '0' }]) });
  const rollup = projectRollup(project, [old, daily('2', '2', { declared: '' })], '', '2026-11-30');
  assert.equal(rollup.computedDays, 3);
  assert.deepEqual([rollup.billedCents, rollup.undeclaredCents, rollup.undeclaredCount], [30000, 20000, 1]);
});

test('no average when a corrected time covers invoices that are not counted', () => {
  const invoices = [daily('1', '3'), daily('2', '2', { declared: '' })];
  assert.equal(projectRollup(project, invoices, '5', '2026-11-30').averagePerDayCents, null);
  assert.equal(projectRollup(project, invoices, '', '2026-11-30').averagePerDayCents, 10000);
});
