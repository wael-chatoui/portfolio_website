import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { alreadySaved, createTrackingQueue, withPending, type TrackingJob } from '../src/lib/studio-tracking-queue';

const job = (id: string, value = 'Payé', update: TrackingJob['update'] = 'payment'): TrackingJob =>
  ({ id, update, label: id, value, changes: update === 'payment' ? { status: value } : { declared: value } });
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
/** A sender whose answers are given by the test, in any order. */
function sender() {
  const sent: string[] = []; const open = new Map<string, { ok: () => void; fail: () => void }>();
  const run = (item: TrackingJob) => new Promise<void>((resolve, reject) => {
    const key = `${item.id}:${item.value}`; sent.push(key); open.set(key, { ok: resolve, fail: () => reject(new Error('refus')) });
  });
  return { sent, run, ok: async (key: string) => { open.get(key)!.ok(); await tick(); }, fail: async (key: string) => { open.get(key)!.fail(); await tick(); } };
}

describe('tracking queue', () => {
  test('changes are visible at once and sent three at a time', async () => {
    const queue = createTrackingQueue(3); const s = sender();
    for (const id of ['a', 'b', 'c', 'd']) queue.add(job(id), s.run);
    assert.equal(queue.pending().length, 4);
    await tick();
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé', 'c:Payé']);
    await s.ok('b:Payé');
    assert.deepEqual(s.sent.at(-1), 'd:Payé');
    assert.deepEqual(queue.pending().map(item => item.id), ['a', 'c', 'd']);
  });

  test('two changes on one invoice are never sent together, and do not hold the others', async () => {
    const queue = createTrackingQueue(3); const s = sender();
    queue.add(job('a'), s.run); queue.add(job('a', 'yes', 'declaration'), s.run); queue.add(job('b'), s.run);
    await tick();
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé']);
    await s.ok('a:Payé');
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé', 'a:yes']);
  });

  test('changing one’s mind replaces the change that was not sent yet', async () => {
    const queue = createTrackingQueue(1); const s = sender();
    queue.add(job('a'), s.run); await tick();
    queue.add(job('b', 'Payé'), s.run); queue.add(job('b', 'Non payé'), s.run);
    await s.ok('a:Payé'); await s.ok('b:Non payé');
    assert.deepEqual(s.sent, ['a:Payé', 'b:Non payé']);
    assert.equal(queue.pending().length, 0);
  });

  test('a failure removes only its own change and the rest goes on', async () => {
    const queue = createTrackingQueue(1); const s = sender();
    queue.add(job('a'), s.run); queue.add(job('b'), s.run); await tick();
    await s.fail('a:Payé');
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé']);
    const records = [{ id: 'a', data: { status: 'Non payé' } }, { id: 'b', data: { status: 'Non payé' } }];
    assert.deepEqual(withPending(records, queue.pending()).map(item => item.data.status), ['Non payé', 'Payé']);
  });

  test('waiting changes can be dropped, and listeners are told', async () => {
    const queue = createTrackingQueue(1); const s = sender(); let calls = 0;
    const stop = queue.subscribe(() => { calls += 1; });
    queue.add(job('a'), s.run); queue.add(job('b'), s.run); await tick();
    assert.deepEqual(queue.cancelWaiting().map(item => item.id), ['b']);
    assert.equal(calls, 3); stop();
    await s.ok('a:Payé');
    assert.equal(calls, 3); assert.equal(queue.pending().length, 0);
  });

  test('the latest change of an invoice wins on screen and saved data is not modified', () => {
    const records = [{ id: 'a', data: { status: 'Non payé', name: 'Site' } }];
    const shown = withPending(records, [job('a'), job('a', 'yes', 'declaration'), job('a', 'Non payé')]);
    assert.deepEqual(shown[0].data, { status: 'Non payé', name: 'Site', declared: 'yes' });
    assert.deepEqual(records[0].data, { status: 'Non payé', name: 'Site' });
    assert.equal(withPending(records, []), records);
  });

  test('a write whose answer was lost is recognised', () => {
    assert.equal(alreadySaved({ status: 'Payé' }, job('a')), true);
    assert.equal(alreadySaved({ status: 'Payé', paymentUnconfirmed: 'yes' }, job('a')), false);
    assert.equal(alreadySaved({ status: 'Non payé', unsent: 'yes' }, job('a', 'Non payé')), false);
    assert.equal(alreadySaved({}, job('a', '', 'declaration')), true);
    assert.equal(alreadySaved(undefined, job('a')), false);
  });
});
