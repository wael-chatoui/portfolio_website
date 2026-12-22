import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, dueItems, isDue } from '../src/lib/studio-agenda';
import { clean, fields } from '../src/lib/studio';
import { parseFile, serializeFile } from '../src/lib/studio-format';

const rec = (id: string, kind: string, data: Record<string, string>) => ({ id, kind, data: { name: id, ...data } });

test('addDays crosses months and years', () => {
  assert.equal(addDays('2026-12-28', 7), '2027-01-04');
  assert.equal(addDays('2026-03-25', 7), '2026-04-01');
});

test('isDue is true for today and the past only', () => {
  assert.equal(isDue('2026-12-22', '2026-12-22'), true);
  assert.equal(isDue('2026-12-01', '2026-12-22'), true);
  assert.equal(isDue('2026-12-23', '2026-12-22'), false);
  assert.equal(isDue('', '2026-12-22'), false);
});

test('dueItems keeps the week ahead and late items, sorted, without closed ones', () => {
  const items = dueItems([
    rec('b', 'project', { nextDate: '2026-12-25', next: 'Envoyer' }),
    rec('a', 'contact', { nextDate: '2026-12-10' }),
    rec('far', 'project', { nextDate: '2026-12-30' }),
    rec('edge', 'contact', { nextDate: '2026-12-29' }),
    rec('done', 'project', { nextDate: '2026-12-23', status: 'Terminé' }),
    rec('lost', 'contact', { nextDate: '2026-12-23', status: 'Sans suite' }),
    rec('none', 'project', {}),
    rec('bad', 'project', { nextDate: '2026-13-40' }),
    rec('inv', 'invoice', { nextDate: '2026-12-23' }),
    { ...rec('broken', 'project', { nextDate: '2026-12-23' }), problem: 'x' },
  ], '2026-12-22');
  assert.deepEqual(items.map(item => item.id), ['a', 'b', 'edge']);
  assert.equal(items[1].next, 'Envoyer');
});

test('nextDate is validated and survives the Markdown round trip', () => {
  assert.ok(fields.project.includes('nextDate') && fields.contact.includes('nextDate'));
  assert.equal(clean('project', { name: 'P', nextDate: '2026-12-08' })?.nextDate, '2026-12-08');
  assert.equal(clean('contact', { name: 'C' })?.nextDate, '');
  assert.equal(clean('project', { name: 'P', nextDate: '08/12/2026' }), null);
  assert.equal(clean('contact', { name: 'C', nextDate: '2026-02-31' }), null);
  const data = clean('project', { name: 'P', next: 'Envoyer', nextDate: '2026-12-08' })!;
  const back = parseFile('project', serializeFile('project', { id: '11111111-1111-4111-8111-111111111111', data }));
  assert.ok(back.ok && back.data.nextDate === '2026-12-08');
  const old = parseFile('contact', serializeFile('contact', { id: '11111111-1111-4111-8111-111111111111', data: { name: 'C' } }).replace(/^nextDate:.*\n/m, ''));
  assert.ok(old.ok && !old.data.nextDate);
});
