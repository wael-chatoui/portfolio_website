import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../src/lib/studio';
import { extraType, type GainData, type GainItem } from '../src/lib/studio-gains';
import { cleanRates, parseRates, type Rate } from '../src/lib/studio-project-data';
import { currentRate, euroText, extraWork, extraWorkText, hoursText, perEuroText, pitchFor, pitchText, plannedCost, projectValue, rateDayCents, rateYearCents, reliability, reliabilityText, targetRate, valueSettings, valueSettingsProblem } from '../src/lib/studio-value';

// Fictional data only.
const today = '2026-06-01';
const id = '1a2b3c4d-1111-4111-8111-111111111111';
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');
const rate = (from: string, amount: string, extra: Partial<Rate> = {}): Rate => ({ from, amount, per: 'jour', state: 'accepté', ...extra });
// 2 days a week for 50 weeks: 100 days a year, so that amounts stay easy to read.
const settings = valueSettings({ daysPerWeek: '2', weeksPerYear: '50' });
const mission = (extra: Record<string, string> = {}) => ({ id, data: { name: 'Mission test', category: 'Mission client', status: 'En cours', workedDays: '10', rates: JSON.stringify([rate('2026-01-01', '10')]), ...extra } });
const gain = (extra: GainData = {}): GainItem => ({ id: 'g1', data: { name: 'Traitement allégé', projectId: id, type: 'Argent économisé', proof: 'mesuré', state: 'en service', startedAt: '2026-05-01', before: '3000', after: '1000', unit: '€', period: 'par an', measuredAt: '2026-05-20', method: 'Relevé de deux semaines', workDays: '6', ...extra } });
const value = (gains: GainItem[] = [], extra: Record<string, string> = {}, general = settings) => projectValue(mission(extra), gains, [], general, today);

describe('value: settings', () => {
  test('empty settings take their default, without any market rate', () => {
    assert.deepEqual(valueSettings(null), { red: 1, orange: 2, coverage: 50, daysPerWeek: 5, weeksPerYear: 47, marketCents: null, marketSource: '', marketDate: '', dollarValue: '' });
    assert.equal(valueSettings({ marketRate: '123,50' }).marketCents, 12350);
  });
  test('settings out of range are refused, by the form and by the file', () => {
    for (const wrong of [{ alertRed: '0' }, { alertCoverage: '101' }, { daysPerWeek: '8' }, { weeksPerYear: '4,5' }, { marketRate: 'cher' }, { marketDate: 'hier' }, { alertRed: '3' }, { alertRed: '2', alertOrange: '1' }] as Record<string, string>[]) {
      assert.ok(valueSettingsProblem(wrong), JSON.stringify(wrong));
      assert.equal(clean('contact', { name: 'Profil', ...wrong }), null, JSON.stringify(wrong));
    }
    assert.equal(valueSettingsProblem({ alertRed: '1,5', alertOrange: '3', alertCoverage: '0', daysPerWeek: '4,5' }), null);
  });
  test('a project can have its own days, weeks and market rate', () => {
    const own = value([], { daysPerWeek: '4', weeksPerYear: '25', marketRate: '300' }, valueSettings({ marketRate: '200', marketSource: 'Étude test' })).settings;
    assert.equal(own.daysPerWeek * own.weeksPerYear, 100); assert.equal(own.marketCents, 30000); assert.equal(own.marketSource, '');
    assert.equal(clean('project', { name: 'P', daysPerWeek: '9' }), null);
    assert.equal(clean('project', { name: 'P', missionEnd: '2026-13-01' }), null);
  });
});

describe('value: rates', () => {
  test('rates are stored oldest first, with ISO days and plain numbers', () => {
    const stored = cleanRates(JSON.stringify([rate('01/03/2026', '1 200,50', { per: 'mois' }), rate('2026-01-01', '10'), rate('', '')]));
    assert.deepEqual(parseRates(stored!), [rate('2026-01-01', '10'), rate('2026-03-01', '1200.50', { per: 'mois' })]);
    assert.equal(cleanRates(''), '');
    for (const wrong of [rate('2026-01', '10'), rate('2026-01-01', ''), rate('2026-01-01', '0'), rate('', '10'), rate('2026-01-01', '10', { per: 'heure' }), rate('2026-01-01', '10', { state: 'espéré' })]) assert.equal(cleanRates(JSON.stringify([wrong])), null, JSON.stringify(wrong));
  });
  test('a day, a month and a fixed price give the cost of a year and of a day', () => {
    assert.equal(rateYearCents(rate('', '10'), settings), 100000);
    assert.equal(rateYearCents(rate('', '100', { per: 'mois' }), settings), 120000);
    assert.equal(rateYearCents(rate('', '5000', { per: 'an' }), settings), 500000);
    assert.equal(rateDayCents(rate('', '100', { per: 'mois' }), settings), 1200);
  });
  test('the rate in force follows the dates; a target is never in force', () => {
    const rates = [rate('2026-01-01', '10'), rate('2026-05-01', '20'), rate('2026-09-01', '30'), rate('2026-02-01', '99', { state: 'visé' })];
    assert.equal(currentRate(rates, today)?.amount, '20');
    assert.equal(currentRate([rate('2026-09-01', '30')], today)?.amount, '30');
    assert.equal(currentRate([rate('2026-02-01', '99', { state: 'visé' })], today), null);
    assert.equal(targetRate(rates)?.amount, '99');
  });
  test('the forecast follows the dated rates, starts with them and stops with the mission', () => {
    assert.equal(plannedCost([], '', settings, today), null);
    assert.equal(plannedCost([rate('2026-01-01', '10')], '', settings, today), 100000);
    // 73 days at 10 a day, then 292 days at 20 a day.
    assert.equal(plannedCost([rate('2026-01-01', '10'), rate('2026-08-13', '20')], '', settings, today), 20000 + 160000);
    assert.equal(plannedCost([rate('2026-08-13', '10')], '', settings, today), 80000);
    assert.equal(plannedCost([rate('2026-01-01', '10')], '2026-08-12', settings, today), 20000);
    assert.equal(plannedCost([rate('2026-01-01', '10')], '2026-05-01', settings, today), 0);
  });
});

describe('value: state of a project', () => {
  // The cost of the test mission is 1 000 € a year.
  test('red below one euro, orange below two, green from two', () => {
    for (const [after, status, perEuro] of [['2001', 'red', 0.999], ['2000', 'orange', 1], ['1001', 'orange', 1.999], ['1000', 'green', 2]] as const) {
      const result = value([gain({ after })]);
      assert.equal(result.status, status, after); assert.equal(result.perEuro, perEuro, after);
    }
  });
  test('the thresholds come from the settings', () => {
    assert.equal(value([gain()], {}, valueSettings({ daysPerWeek: '2', weeksPerYear: '50', alertRed: '3', alertOrange: '4' })).status, 'red');
  });
  test('too few days with a measured gain: no alert, the days to measure are shown', () => {
    const result = value([gain({ workDays: '4' })]);
    assert.equal(result.status, 'open'); assert.equal(result.measuredDays, 4); assert.equal(result.workedDays, 10); assert.equal(result.coverage, 0.4);
    assert.equal(value().status, 'open');
    assert.equal(value([gain({ workDays: '5' })]).status, 'green');
    assert.equal(value([], {}, valueSettings({ alertCoverage: '0' })).status, 'red');
  });
  test('an estimate never turns the alert off', () => {
    const result = value([gain({ workDays: '6', after: '2500' }), { id: 'g2', data: { ...gain().data, proof: 'estimé', before: '90000' } }]);
    assert.equal(result.status, 'red'); assert.equal(result.measuredCents, 50000); assert.equal(result.potentialCents, 8900000);
  });
  test('no accepted rate, own product, finished mission: never an alert', () => {
    assert.equal(value([gain()], { rates: '' }).status, 'noRate');
    assert.equal(value([gain()], { rates: JSON.stringify([rate('2026-01-01', '10', { state: 'visé' })]) }).status, 'noRate');
    assert.equal(value([gain()], { category: 'Produit personnel' }).status, 'untracked');
    assert.equal(value([gain()], { status: 'Terminé' }).status, 'finished');
    assert.equal(value([gain()], { missionEnd: '2026-05-31' }).status, 'finished');
  });
  test('the gains of another project are ignored', () => assert.equal(value([gain({ projectId: 'autre' })]).measuredCents, 0));
});

describe('value: reliability', () => {
  test('only the marked lines count, from the achievements and from the gains', () => {
    const achievements = JSON.stringify([{ date: '2026-01', text: 'Un', deadline: 'tenu', incident: 'sans panne' }, { date: '2026-02', text: 'Deux', deadline: 'dépassé' }, { date: '2026-03', text: 'Trois' }]);
    const marks = reliability(achievements, value([gain({ deadline: 'tenu', incident: 'panne' })]).facts);
    assert.deepEqual(marks, { deliveries: 4, onTime: 2, deadlines: 3, sound: 1, incidents: 2 });
    assert.equal(reliabilityText(marks), '2 sur 3 dans les délais, 1 sur 2 sans panne après la mise en ligne');
    assert.equal(reliabilityText(reliability('', [])), '');
  });
});

describe('value: work done on top of the mission', () => {
  const extra = (day: number, more: GainData = {}): GainItem => ({ id: `e${day}`, data: { name: `Appel ${day}`, projectId: id, type: extraType, startedAt: `2026-05-${String(day).padStart(2, '0')}`, ...more } });
  test('time reads the French way', () => assert.deepEqual([0.25, 0.75, 1, 1.5, 2.05, 12].map(hoursText), ['15 min', '45 min', '1 h', '1 h 30', '2 h 03', '12 h']));
  test('it changes neither the totals nor the alert, and is quoted oldest first', () => {
    const facts = value([gain(), extra(20, { name: 'Installation sur place', hours: '2' }), extra(3, { hours: '0.5' }), extra(8, { startedAt: '' })]);
    const alone = value([gain()]);
    assert.deepEqual([facts.measuredCents, facts.status, facts.perEuro, facts.potentialCents, facts.measuredDays], [alone.measuredCents, alone.status, alone.perEuro, alone.potentialCents, alone.measuredDays]);
    assert.equal(extraWorkText(extraWork(facts.facts)), '2 h 30');
    const text = plain(pitchText(pitchFor(facts, { amount: '15', per: 'jour' })!, facts, reliability('', [])));
    assert.match(text, /\nFait en plus, hors mission \(2 h 30\) :\n- 03\/05\/2026 : Appel 3 \(30 min\)\n- 20\/05\/2026 : Installation sur place \(2 h\)$/);
  });
  test('a long list keeps the latest lines and says how many are older', () => {
    const facts = value(Array.from({ length: 14 }, (_, i) => extra(i + 1)));
    const lines = pitchText(pitchFor(facts, { amount: '15', per: 'jour' })!, facts, reliability('', [])).split('\n');
    const from = lines.indexOf('Fait en plus, hors mission :');
    assert.deepEqual(lines.slice(from + 1, from + 3), ['- 2 plus anciennes', '- 03/05/2026 : Appel 3']);
    assert.equal(lines.length, from + 14);
  });
  test('the total says « au moins » when a line has no time', () => {
    assert.equal(extraWorkText(extraWork(value([extra(1), extra(2, { hours: '1.5' })]).facts)), 'au moins 1 h 30');
    assert.equal(extraWorkText(extraWork(value([extra(1)]).facts)), '');
  });
});

describe('value: pitch', () => {
  const market = valueSettings({ daysPerWeek: '2', weeksPerYear: '50', marketRate: '40', marketSource: 'Étude test', marketDate: '2026-05-15' });
  const pitch = (amount: string, gains: GainItem[] = [gain()], general = market) => pitchFor(value(gains, {}, general), { amount, per: 'jour' });
  test('the verdict goes from the gains to the market, then to nothing', () => {
    assert.equal(pitch('10')?.verdict, 'gains');
    assert.equal(pitch('15')?.verdict, 'close');
    assert.equal(pitch('30')?.verdict, 'market');
    assert.equal(pitch('40')?.verdict, 'none');
    assert.equal(pitch('30', [gain()], settings)?.verdict, 'none');
    // Low thresholds never turn a loss for the client into an argument.
    assert.equal(pitch('30', [gain()], valueSettings({ daysPerWeek: '2', weeksPerYear: '50', alertRed: '0,2', alertOrange: '0,5' }))?.verdict, 'none');
    for (const wrong of ['', '0', 'cher']) assert.equal(pitch(wrong), null);
  });
  test('it says what is missing and how far the market is', () => {
    const result = pitch('30')!;
    assert.equal(result.current?.yearCents, 100000); assert.equal(result.target.yearCents, 300000);
    assert.equal(result.neededCents, 600000); assert.equal(result.missingCents, 400000); assert.equal(result.marketGapCents, 1000);
  });
  test('the text holds checkable facts only, never an estimate', () => {
    const facts = value([gain({ quote: 'Travail très soigné.', quoteAuthor: 'Camille Test', quoteDate: '2026-05-21' }), { id: 'g2', data: { ...gain().data, name: 'Piste prometteuse', proof: 'estimé' } }], {}, market);
    const text = plain(pitchText(pitchFor(facts, { amount: '30', per: 'jour' })!, facts, { deliveries: 1, onTime: 1, deadlines: 1, sound: 0, incidents: 0 }));
    assert.deepEqual(text.split('\n'), [
      'Tarif actuel : 10 € par jour, soit 1 000 € par an.',
      'Tarif visé : 30 € par jour, soit 3 000 € par an.',
      'Gains mesurés et en service : 2 000 € par an.',
      '- Traitement allégé : 2 000 € par an. Mesuré le 20/05/2026 : Relevé de deux semaines',
      'Prix du marché : 40 € par jour (Étude test, relevé le 15/05/2026). Le tarif visé est 10 € en dessous.',
      'Fiabilité : 1 sur 1 dans les délais.',
      'Avis du client : « Travail très soigné. » (Camille Test, 21/05/2026)',
    ]);
    assert.ok(!text.includes('Piste prometteuse'));
    const written = (amount: string) => plain(pitchText(pitchFor(facts, { amount, per: 'jour' })!, facts, reliability('', [])));
    // What would speak against the rate stays on the screen, not in the text for the client.
    assert.match(written('15'), /Au tarif visé, le client récupère 1,33 € pour 1 € payé\./);
    assert.match(written('40'), /Le tarif visé est au même niveau\./);
    assert.doesNotMatch(written('41'), /marché|récupère/);
    const none = value([], {}, settings);
    assert.deepEqual(plain(pitchText(pitchFor(none, { amount: '30', per: 'jour' })!, none, reliability('', []))).split('\n'), ['Tarif actuel : 10 € par jour, soit 1 000 € par an.', 'Tarif visé : 30 € par jour, soit 3 000 € par an.']);
  });
  test('amounts are never rounded up to a better figure', () => {
    assert.equal(plain(perEuroText(1.999)), '1,99 €'); assert.equal(plain(perEuroText(2)), '2,00 €');
    assert.equal(plain(euroText(123456)), '1 234,56 €'); assert.equal(plain(euroText(123400)), '1 234 €');
  });
});
