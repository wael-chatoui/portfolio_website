import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../src/lib/studio';
import { cleanFigures, displayFigure, emptyFigure, figureValue, maxFigures, parseFigures } from '../src/lib/studio-project-data';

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
