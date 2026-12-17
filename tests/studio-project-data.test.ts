import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../src/lib/studio';
import { achievementDate, achievementDateText, cleanAchievements, cleanFigures, displayFigure, emptyFigure, figureValue, maxFigures, parseAchievements, parseFigures } from '../src/lib/studio-project-data';

const figure = { label: 'Argent économisé', value: '12 000,50', unit: '€', period: 'par an', source: 'Donné par le client' };

test('project figures accept French number formats and are stored as typed', () => {
  assert.equal(figureValue('12 000,50'), '12000.50');
  assert.equal(figureValue('-30'), '-30');
  for (const value of ['', 'beaucoup', '1,234', '1.2.3']) assert.equal(figureValue(value), null);
  const saved = clean('project', { name: 'Projet', figures: JSON.stringify([{ ...figure, surprise: 'ignored' }]) });
  assert.deepEqual(JSON.parse(saved!.figures), [figure]);
  assert.equal(clean('project', { name: 'Projet', figures: saved!.figures })?.figures, saved!.figures);
});
test('projects saved before the Data tab stay valid and blank rows are dropped', () => {
  assert.equal(clean('project', { name: 'Ancien projet' })?.figures, '');
  assert.deepEqual(parseFigures(undefined), []);
  assert.equal(cleanFigures(JSON.stringify([emptyFigure()])), '');
});
test('incomplete or unknown project figures are refused', () => {
  const refused = [{ ...figure, label: ' ' }, { ...figure, value: '' }, { ...figure, unit: '$' }, { ...figure, period: 'parfois' }, { ...figure, value: 12 }, null];
  for (const item of refused) assert.equal(clean('project', { name: 'Projet', figures: JSON.stringify([item]) }), null);
  assert.equal(clean('project', { name: 'Projet', figures: '{' }), null);
  assert.equal(clean('project', { name: 'Projet', figures: JSON.stringify(Array(maxFigures + 1).fill(figure)) }), null);
});
test('project figures are displayed with their unit and period', () => {
  assert.equal(displayFigure(figure).replace(/\s/g, ' '), '12 000,50 € par an');
  assert.equal(displayFigure({ ...figure, value: '8', unit: 'nombre', period: 'au total' }), '8 au total');
  assert.equal(displayFigure({ ...figure, value: '' }), '');
});

test('the portfolio flag is optional, stored only when yes, and refused for other values', () => {
  const shown = { ...figure, portfolio: 'yes' };
  assert.deepEqual(JSON.parse(clean('project', { name: 'Projet', figures: JSON.stringify([shown]) })!.figures), [shown]);
  assert.deepEqual(JSON.parse(cleanFigures(JSON.stringify([{ ...figure, portfolio: '' }]))!), [figure]);
  assert.equal(cleanFigures(JSON.stringify([{ ...figure, portfolio: 'oui' }])), null);
  assert.equal(cleanFigures(JSON.stringify([{ ...figure, portfolio: true }])), null);
  assert.equal(cleanFigures(JSON.stringify([{ ...emptyFigure(), portfolio: 'yes' }])), '');
});
test('achievements keep their order, need a real date and a text, and stay on one line', () => {
  assert.deepEqual(parseAchievements(undefined), []);
  assert.equal(cleanAchievements(''), '');
  assert.equal(cleanAchievements(JSON.stringify([{ date: '', text: '' }])), '');
  assert.equal(cleanAchievements(JSON.stringify([{ date: ' 2026-11-02 ', text: 'Une\nligne\u2028coupée ' }])), JSON.stringify([{ date: '2026-11-02', text: 'Une ligne coupée' }]));
  for (const item of [{ date: '2026-13-01', text: 'x' }, { date: '2026-11-02', text: '' }, { date: '', text: 'x' }, { date: '2026-11-02', text: 'x'.repeat(501) }, { date: 5, text: 'x' }]) assert.equal(cleanAchievements(JSON.stringify([item])), null);
  assert.equal(cleanAchievements('{'), null);
  assert.equal(cleanAchievements(JSON.stringify(Array(201).fill({ date: '2026-11-02', text: 'x' }))), null);
});

test('an achievement can be dated by day, month or year, in French or ISO form', () => {
  for (const [typed, stored] of [['02/11/2026', '2026-11-02'], ['2/11/2026', '2026-11-02'], ['11/2026', '2026-11'], ['2026', '2026'], ['2026-11', '2026-11'], ['2026-11-02', '2026-11-02']]) assert.equal(achievementDate(typed), stored, typed);
  for (const wrong of ['', '13/2026', '31/02/2026', '26', 'hier', '2026-', '2026-11-02-01']) assert.equal(achievementDate(wrong), null, wrong);
  assert.equal(achievementDateText('2026-11-02'), '02/11/2026');
  assert.equal(achievementDateText('2026-11'), '11/2026');
  assert.equal(achievementDateText('2026'), '2026');
});
