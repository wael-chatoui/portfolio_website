import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../src/lib/studio';
import { achievementDate, achievementDateText, cleanAchievements, parseAchievements } from '../src/lib/studio-project-data';

test('achievements keep their order, need a real date and a text, and stay on one line', () => {
  assert.deepEqual(parseAchievements(undefined), []);
  assert.equal(cleanAchievements(''), '');
  assert.equal(cleanAchievements(JSON.stringify([{ date: '', text: '' }])), '');
  assert.equal(cleanAchievements(JSON.stringify([{ date: ' 2026-11-02 ', text: 'Une\nligne\u2028coupée ' }])), JSON.stringify([{ date: '2026-11-02', text: 'Une ligne coupée' }]));
  for (const item of [{ date: '2026-13-01', text: 'x' }, { date: '2026-11-02', text: '' }, { date: '', text: 'x' }, { date: '2026-11-02', text: 'x'.repeat(501) }, { date: 5, text: 'x' }]) assert.equal(cleanAchievements(JSON.stringify([item])), null);
  assert.equal(cleanAchievements('{'), null);
  assert.equal(cleanAchievements(JSON.stringify(Array(201).fill({ date: '2026-11-02', text: 'x' }))), null);
});

test('the marks of an achievement are optional, and refused when unknown', () => {
  const marked = { date: '2026-11-02', text: 'x', deadline: 'tenu', incident: 'panne' };
  assert.equal(cleanAchievements(JSON.stringify([marked, { ...marked, deadline: '', incident: '' }])), JSON.stringify([marked, { date: '2026-11-02', text: 'x' }]));
  for (const wrong of [{ deadline: 'oui' }, { incident: 'non' }, { deadline: 1 }]) assert.equal(cleanAchievements(JSON.stringify([{ ...marked, ...wrong }])), null);
  assert.equal(clean('project', { name: 'Ancien projet' })?.achievements, '');
});

test('an achievement can be dated by day, month or year, in French or ISO form', () => {
  for (const [typed, stored] of [['02/11/2026', '2026-11-02'], ['2/11/2026', '2026-11-02'], ['11/2026', '2026-11'], ['2026', '2026'], ['2026-11', '2026-11'], ['2026-11-02', '2026-11-02']]) assert.equal(achievementDate(typed), stored, typed);
  for (const wrong of ['', '13/2026', '31/02/2026', '26', 'hier', '2026-', '2026-11-02-01']) assert.equal(achievementDate(wrong), null, wrong);
  assert.equal(achievementDateText('2026-11-02'), '02/11/2026');
  assert.equal(achievementDateText('2026-11'), '11/2026');
  assert.equal(achievementDateText('2026'), '2026');
});
