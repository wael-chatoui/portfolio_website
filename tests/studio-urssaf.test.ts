import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acreEndDate, urssafEstimate, urssafRate, urssafSettings } from '../src/lib/studio-urssaf';
import { clean } from '../src/lib/studio';

const paid = (amount: string, paidAt: string, extra: Record<string, string> = {}) => ({ kind: 'invoice', data: { issuedAt: '2026-01-01T00:00:00Z', declared: 'yes', status: 'Payé', amount, paidAt, ...extra } });
const today = '2026-12-17';
const bic = { activity: 'bic', acreStart: '2025-11-08', incomeTax: false } as const;

test('the ACRE ends with the third quarter after the one of the start', () => {
  assert.equal(acreEndDate('2025-11-08'), '2026-09-30');
  assert.equal(acreEndDate('2025-12-15'), '2026-09-30');
  assert.equal(acreEndDate('2026-09-03'), '2027-06-30'); // example of service-public.fr
  assert.equal(acreEndDate('2026-04-01'), '2027-03-31');
  assert.equal(acreEndDate('2026-01-01'), '2026-12-31');
  assert.equal(acreEndDate(''), null);
});

test('rates follow the activity, the day of payment, the ACRE and the income tax option', () => {
  assert.deepEqual(urssafRate(bic, '2026-09-30'), { rate: 1070, acre: true });
  assert.deepEqual(urssafRate(bic, '2026-10-01'), { rate: 2130, acre: false });
  const bnc = { activity: 'bnc', acreStart: '2025-11-08', incomeTax: false } as const;
  assert.equal(urssafRate(bnc, '2025-12-31').rate, 1250);
  assert.equal(urssafRate(bnc, '2026-01-01').rate, 1300);
  assert.equal(urssafRate(bnc, '2026-10-01').rate, 2580);
  assert.equal(urssafRate({ ...bnc, incomeTax: true }, '2026-10-01').rate, 2800);
  assert.equal(urssafRate({ ...bic, acreStart: '2026-07-01' }, '2026-08-01').rate, 1600);
  assert.equal(urssafRate({ ...bic, acreStart: '' }, '2026-01-01').rate, 2130);
});

test('the estimate splits a year that crosses the end of the ACRE and only counts declared payments', () => {
  const records = [
    paid('1000', '2026-10-05'), paid('500', '2026-11-02'), paid('2000', '2026-09-30'),
    paid('9999', '2026-10-05', { declared: '' }), paid('9999', '2026-10-05', { status: 'Non payé' }),
  ];
  assert.deepEqual(urssafEstimate(records, 'year', today, bic), { total: 21400 + 31950, unchecked: false, lines: [
    { rate: 1070, acre: true, revenue: 200000, due: 21400 }, { rate: 2130, acre: false, revenue: 150000, due: 31950 }] });
  assert.equal(urssafEstimate(records, 'quarter', today, bic).total, 31950);
  assert.equal(urssafEstimate([], 'quarter', today, bic).total, 0);
  assert.equal(urssafEstimate([paid('100', '2027-01-04')], 'month', '2027-01-10', bic).unchecked, true);
});

test('settings come from the profile, which refuses unknown values', () => {
  assert.equal(urssafSettings(null), null);
  assert.equal(urssafSettings({ name: 'X', acre: 'yes' }), null);
  assert.deepEqual(urssafSettings({ urssafActivity: 'bic', activityStart: '2025-11-08' }), { activity: 'bic', acreStart: '', incomeTax: false });
  assert.deepEqual(urssafSettings({ urssafActivity: 'bic', activityStart: '2025-11-08', acre: 'yes' }), bic);
  assert.equal(clean('contact', { name: 'X', urssafActivity: 'autre' }), null);
  assert.equal(clean('contact', { name: 'X', activityStart: '2025-13-08' }), null);
  assert.equal(clean('contact', { name: 'X', urssafActivity: 'bnc', activityStart: '2025-11-08', acre: 'yes' })?.acre, 'yes');
});
