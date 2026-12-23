import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../src/lib/studio';
import { decimalText, extraType, gainFormatProblem, gainPerYear, gainProblem, gainTotals, normalizeGain, type GainData, type GainItem } from '../src/lib/studio-gains';

// Fictional data only.
const today = '2026-06-01';
const project = '1a2b3c4d-1111-4111-8111-111111111111';
const saved = (extra: GainData = {}): GainData => ({ name: 'Traitement allégé', projectId: project, type: 'Argent économisé', proof: 'mesuré', state: 'en service', startedAt: '2026-05-02', before: '30', after: '20', unit: '€', period: 'par mois', measuredAt: '2026-05-20', method: 'Relevé de deux semaines', workDays: '2', ...extra });
const item = (id: string, extra: GainData = {}): GainItem => ({ id, data: saved(extra) });
const totals = (...items: GainItem[]) => gainTotals(items, today);

describe('gain: values', () => {
  test('numbers are read the French way and refused when they are not numbers', () => {
    assert.equal(decimalText('1 500,50'), '1500.50');
    assert.equal(decimalText('1\u202f500'), '1500');
    assert.equal(decimalText('0,9355', 6), '0.9355');
    for (const wrong of ['', '-3', '1,234', 'deux', '1.2.3']) assert.equal(decimalText(wrong), null, wrong);
  });
  test('normalizing keeps plain numbers, drops the unit value of euros and forces hours for time', () => {
    const result = normalizeGain(saved({ before: '1 200,5', unitValue: '3', share: '50 %' }));
    assert.equal(result.before, '1200.5'); assert.equal(result.unitValue, ''); assert.equal(result.share, '50');
    assert.equal(normalizeGain(saved({ type: 'Temps gagné', unit: '€', unitValue: '18' })).unit, 'heures');
    assert.equal(normalizeGain(saved({ before: 'beaucoup' })).before, 'beaucoup');
  });
  test('a file with an unknown word, number, share or date is refused by the studio', () => {
    for (const extra of [{ type: 'Autre' }, { proof: 'sûr' }, { before: '-3' }, { share: '0' }, { share: '101' }, { measuredAt: '2026-02-31' }, { publicOk: 'oui' }, { incident: 'peut-être' }] as GainData[]) {
      assert.ok(gainFormatProblem(saved(extra)), JSON.stringify(extra));
      assert.equal(clean('gain', saved(extra)), null, JSON.stringify(extra));
    }
    assert.equal(clean('gain', saved({ before: '1 200,5' }))?.before, '1200.5');
  });
  test('an unfinished gain is readable but named as incomplete', () => {
    assert.ok(clean('gain', { name: 'Idée', projectId: project }));
    assert.equal(gainTotals([{ id: 'a', data: { name: 'Idée', projectId: project } }], today).facts[0].standing, 'incomplete');
  });
});

describe('gain: work done on top of the mission', () => {
  const extra = (more: GainData = {}): GainData => ({ name: 'Installation sur place', projectId: project, type: extraType, startedAt: '2026-05-12', hours: '1,5', ...more });
  test('a name, a project and a day are enough', () => {
    assert.equal(gainProblem(extra()), null); assert.equal(gainProblem(extra({ hours: '' })), null);
    assert.equal(gainProblem(extra({ startedAt: '' }))?.field, 'startedAt');
    assert.equal(gainProblem(extra({ quote: 'Merci' }))?.field, 'quoteAuthor');
    assert.equal(clean('gain', extra({ hours: 'deux' })), null);
  });
  test('it never carries an amount, whatever was typed before', () => {
    const stored = clean('gain', saved({ ...extra(), share: '50' }))!;
    assert.deepEqual(Object.fromEntries(Object.entries(stored).filter(([, value]) => value)), { name: 'Installation sur place', projectId: project, type: extraType, startedAt: '2026-05-12', hours: '1.5' });
    const all = totals(item('a'), { id: 'b', data: saved(extra()) });
    assert.equal(all.facts[1].standing, 'extra'); assert.equal(all.facts[1].perYearCents, null);
    assert.deepEqual([all.measuredCents, all.potentialCents, all.soFarCents, all.measuredDays], [totals(item('a')).measuredCents, 0, totals(item('a')).soFarCents, 2]);
  });
  test('hours only belong to it', () => assert.equal(clean('gain', saved({ hours: '3' }))?.hours, ''));
});

describe('gain: what is missing', () => {
  const field = (extra: GainData) => gainProblem(saved(extra))?.field;
  test('a complete gain has no problem', () => assert.equal(gainProblem(saved()), null));
  test('each missing piece is named', () => {
    for (const [extra, expected] of [
      [{ name: ' ' }, 'name'], [{ projectId: '' }, 'projectId'], [{ type: '' }, 'type'], [{ proof: '' }, 'proof'], [{ state: '' }, 'state'],
      [{ before: '' }, 'before'], [{ after: '' }, 'after'], [{ unit: '' }, 'unit'], [{ period: '' }, 'period'],
      [{ unit: '$' }, 'unitValue'], [{ unit: 'nombre', unitValue: '0' }, 'unitValue'], [{ unit: 'heures', unitValue: '18' }, 'unit'],
      [{ measuredAt: '' }, 'measuredAt'], [{ method: '' }, 'method'], [{ startedAt: '' }, 'startedAt'], [{ state: 'arrêté' }, 'endedAt'],
      [{ endedAt: '2026-01-01' }, 'endedAt'], [{ quote: 'Très bien.' }, 'quoteAuthor'], [{ publicOk: 'yes' }, 'approvedBy'], [{ publicOk: 'yes', approvedBy: 'Camille Test' }, 'approvedAt'],
    ] as [GainData, string][]) assert.equal(field(extra), expected, JSON.stringify(extra));
  });
  test('an estimate needs no measure, and an open gain needs no figure', () => {
    assert.equal(gainProblem(saved({ proof: 'estimé', measuredAt: '', method: '' })), null);
    assert.equal(gainProblem(saved({ proof: 'à chiffrer', before: '', after: '', unit: '', period: '', measuredAt: '', method: '' })), null);
  });
});

describe('gain: amounts', () => {
  test('each period is turned into a year', () => {
    for (const [period, expected] of [['une fois', 1000], ['par jour', 365000], ['par semaine', 52000], ['par mois', 12000], ['par an', 1000]] as const) assert.equal(gainPerYear(saved({ period }))?.mine, expected, period);
  });
  test('money earned grows, money saved drops, and a loss stays negative', () => {
    assert.equal(gainPerYear(saved({ type: 'Argent gagné', before: '20', after: '30', period: 'par an' }))?.mine, 1000);
    assert.equal(gainPerYear(saved({ before: '20', after: '30', period: 'par an' }))?.mine, -1000);
  });
  test('dollars, hours and counts use the value of one unit', () => {
    assert.equal(gainPerYear(saved({ unit: '$', unitValue: '0.9', period: 'par an' }))?.mine, 900);
    assert.equal(gainPerYear(saved({ type: 'Temps gagné', unit: 'heures', unitValue: '18', period: 'par an' }))?.mine, 18000);
    assert.equal(gainPerYear(saved({ type: 'Argent gagné', before: '0', after: '3', unit: 'nombre', unitValue: '45,5', period: 'par an' }))?.mine, 13650);
  });
  test('a value that is not a number gives no amount instead of counting as zero', () => {
    for (const extra of [{ after: 'abc' }, { before: '1,2,3' }, { unit: '$', unitValue: 'x' }, { unit: 'nombre' }, { proof: 'à chiffrer' }] as GainData[]) assert.equal(gainPerYear(saved(extra)), null, JSON.stringify(extra));
  });
  test('only the share of the owner counts', () => assert.deepEqual(gainPerYear(saved({ period: 'par an', share: '40' })), { all: 1000, mine: 400 }));
});

describe('gain: totals', () => {
  test('only a complete gain, measured and in service, is added up', () => {
    const result = totals(item('a'), item('b', { proof: 'estimé' }), item('c', { state: 'prévu' }), item('d', { state: 'arrêté', endedAt: '2026-05-20' }), item('e', { proof: 'à chiffrer' }), item('f', { method: '' }), item('g', { startedAt: '2026-07-01' }));
    assert.deepEqual(result.facts.map(fact => fact.standing), ['counted', 'estimated', 'waiting', 'stopped', 'open', 'incomplete', 'waiting']);
    assert.equal(result.measuredCents, 12000);
    assert.equal(result.potentialCents, 36000);
    assert.equal(result.measuredDays, 4);
  });
  test('what was already brought runs from the first day in service, to the end date when there is one', () => {
    assert.equal(totals(item('a', { before: '365', after: '0', period: 'par an' })).soFarCents, 3000);
    assert.equal(totals(item('a', { before: '365', after: '0', period: 'par an', state: 'arrêté', endedAt: '2026-05-12' })).soFarCents, 1000);
    assert.equal(totals(item('a', { period: 'une fois' })).soFarCents, 1000);
  });
  test('an end date in the year ahead shortens the forecast', () => {
    assert.equal(totals(item('a', { before: '365', after: '0', period: 'par an', endedAt: '2026-06-10' })).measuredCents, 1000);
    assert.equal(totals(item('a', { endedAt: '2026-05-31' })).facts[0].standing, 'stopped');
  });
  test('a one-off gain counts for twelve months, then belongs to the past', () => {
    assert.equal(totals(item('a', { period: 'une fois', startedAt: '2025-06-02' })).facts[0].standing, 'counted');
    const old = totals(item('a', { period: 'une fois', startedAt: '2025-06-01' }));
    assert.equal(old.facts[0].standing, 'past'); assert.equal(old.measuredCents, 0); assert.equal(old.soFarCents, 1000);
  });
  test('a gain included in another one is never counted twice', () => {
    const both = totals(item('whole', { before: '100', after: '0' }), item('part', { includedIn: 'whole' }));
    assert.deepEqual(both.facts.map(fact => fact.standing), ['counted', 'included']);
    assert.equal(both.measuredCents, 120000);
    // The whole is only an estimate: the measured part counts, and the estimate promises the rest.
    const partial = totals(item('whole', { before: '100', after: '0', proof: 'estimé' }), item('part', { includedIn: 'whole' }));
    assert.equal(partial.measuredCents, 12000); assert.equal(partial.potentialCents, 108000);
    const twoEstimates = totals(item('whole', { before: '100', after: '0', proof: 'estimé' }), item('part', { includedIn: 'whole', proof: 'estimé' }));
    assert.equal(twoEstimates.potentialCents, 120000);
  });
  test('a missing parent or a loop never hides a gain nor blocks the page', () => {
    assert.equal(totals(item('a', { includedIn: 'gone' })).measuredCents, 12000);
    for (const loop of [[item('a', { includedIn: 'a' })], [item('a', { includedIn: 'b' }), item('b', { includedIn: 'a' }), item('c', { includedIn: 'a' })]]) {
      const result = totals(...loop);
      assert.ok(result.facts.every(fact => fact.standing === 'incomplete')); assert.equal(result.measuredCents, 0);
    }
  });
});
