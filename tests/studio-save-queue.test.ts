import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { addFailure, alreadySaved, createSaveQueue, mergeLoaded, saveRequest, withPending, type RecordItem, type SaveJob } from '../src/lib/studio-save-queue';

const job = (id: string, value = 'Payé', action: SaveJob['action'] = 'payment', more: Partial<SaveJob> = {}): SaveJob =>
  ({ id, kind: 'invoice', action, label: id, value, fields: {}, changes: action === 'payment' ? { status: value } : action === 'declaration' ? { declared: value } : {}, ...more });
const edit = (id: string, fields: Record<string, string>, value = 'record'): SaveJob => job(id, value, 'edit', { kind: 'project', fields, changes: fields });
const record = (id: string, data: Record<string, string> = {}, base = `base-${id}`): RecordItem => ({ id, kind: 'invoice', data, updated_at: '', base });
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
/** A sender whose answers are given by the test, in any order. */
function sender() {
  const sent: string[] = []; const jobs: SaveJob[] = []; const open = new Map<string, { ok: () => void; fail: () => void }>();
  const run = (item: SaveJob) => new Promise<void>((resolve, reject) => {
    const key = `${item.id}:${item.value || item.action}`; sent.push(key); jobs.push(item); open.set(key, { ok: resolve, fail: () => reject(new Error('refus')) });
  });
  return { sent, jobs, run, ok: async (key: string) => { open.get(key)!.ok(); await tick(); }, fail: async (key: string) => { open.get(key)!.fail(); await tick(); } };
}

describe('save queue', () => {
  test('changes are visible at once and sent three at a time', async () => {
    const queue = createSaveQueue(3); const s = sender();
    for (const id of ['a', 'b', 'c', 'd']) queue.add(job(id), s.run);
    assert.equal(queue.pending().length, 4);
    await tick();
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé', 'c:Payé']);
    await s.ok('b:Payé');
    assert.deepEqual(s.sent.at(-1), 'd:Payé');
    assert.deepEqual(queue.pending().map(item => item.id), ['a', 'c', 'd']);
  });

  test('two changes on one record are never sent together, and do not hold the others', async () => {
    const queue = createSaveQueue(3); const s = sender();
    queue.add(job('a'), s.run); queue.add(job('a', 'yes', 'declaration'), s.run); queue.add(job('b'), s.run);
    await tick();
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé']);
    await s.ok('a:Payé');
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé', 'a:yes']);
  });

  test('invoices are numbered one at a time, in order, while payments go on', async () => {
    const queue = createSaveQueue(3); const s = sender(); const lane = { lane: 'numbers' };
    queue.add(job('n1', '', 'create', lane), s.run); queue.add(job('n2', '', 'create', lane), s.run);
    queue.add(job('n2', 'yes', 'declaration'), s.run); queue.add(job('a'), s.run);
    await tick();
    assert.deepEqual(s.sent, ['n1:create', 'a:Payé'], 'the declaration does not overtake the creation of its invoice');
    await s.ok('n1:create');
    assert.equal(s.sent.at(-1), 'n2:create');
    await s.ok('n2:create');
    assert.equal(s.sent.at(-1), 'n2:yes');
  });

  test('changing one’s mind replaces the change that was not sent yet', async () => {
    const queue = createSaveQueue(1); const s = sender();
    queue.add(job('a'), s.run); await tick();
    queue.add(job('b', 'Payé'), s.run); queue.add(job('b', 'Non payé'), s.run);
    await s.ok('a:Payé'); await s.ok('b:Non payé');
    assert.deepEqual(s.sent, ['a:Payé', 'b:Non payé']);
    assert.equal(queue.pending().length, 0);
  });

  test('what must follow a change follows the one that replaces it', async () => {
    const queue = createSaveQueue(1); const s = sender(); const follow = job('credit', '2026-01-02', 'send');
    queue.add(job('a'), s.run); await tick();
    queue.add(job('b', 'Non payé', 'payment', { follow }), s.run); queue.add(job('b', 'Payé', 'payment', { follow: undefined }), s.run);
    await s.ok('a:Payé');
    assert.deepEqual([s.jobs.at(-1)!.value, s.jobs.at(-1)!.follow], ['Payé', follow]);
    assert.equal(JSON.stringify(saveRequest(s.jobs.at(-1)!, record('b'))).includes('credit'), false, 'the server is told of one change at a time');
  });

  test('two edits waiting on one record are sent together, and nothing typed is lost', async () => {
    const queue = createSaveQueue(1); const s = sender();
    queue.add(job('a'), s.run); await tick();
    queue.add(edit('p', { next: 'Appeler', notes: 'un' }), s.run); queue.add(edit('p', { notes: 'deux' }), s.run);
    await s.ok('a:Payé');
    assert.deepEqual(s.jobs.at(-1)!.fields, { next: 'Appeler', notes: 'deux' });
    queue.add(edit('p', { name: 'Site' }), s.run);
    assert.equal(queue.pending().length, 2, 'an edit already sent is left alone');
  });

  test('two sendings of one invoice are both kept; a deletion drops what was waiting', async () => {
    const queue = createSaveQueue(1); const s = sender();
    queue.add(job('z'), s.run); await tick();
    queue.add(job('a', '2026-01-02', 'send'), s.run); queue.add(job('a', '2026-01-03', 'send'), s.run);
    assert.equal(queue.pending().length, 3);
    queue.add(job('a', '', 'delete'), s.run);
    assert.deepEqual(queue.pending().map(item => item.action), ['payment', 'delete']);
  });

  test('a failure removes only its own change and the rest goes on', async () => {
    const queue = createSaveQueue(1); const s = sender();
    queue.add(job('a'), s.run); queue.add(job('b'), s.run); await tick();
    await s.fail('a:Payé');
    assert.deepEqual(s.sent, ['a:Payé', 'b:Payé']);
    const records = [record('a', { status: 'Non payé' }), record('b', { status: 'Non payé' })];
    assert.deepEqual(withPending(records, queue.pending()).map(item => item.data.status), ['Non payé', 'Payé']);
  });

  test('waiting changes can be dropped, and listeners are told', async () => {
    const queue = createSaveQueue(1); const s = sender(); let calls = 0;
    const stop = queue.subscribe(() => { calls += 1; });
    queue.add(job('a'), s.run); queue.add(job('b'), s.run); await tick();
    assert.deepEqual(queue.cancelWaiting().map(item => item.id), ['b']);
    assert.equal(calls, 3); stop();
    await s.ok('a:Payé');
    assert.equal(calls, 3); assert.equal(queue.pending().length, 0);
  });
});

describe('records on screen', () => {
  test('the latest change wins and saved data is not modified', () => {
    const records = [record('a', { status: 'Non payé', name: 'Site' })];
    const shown = withPending(records, [job('a'), job('a', 'yes', 'declaration'), job('a', 'Non payé')]);
    assert.deepEqual(shown[0].data, { status: 'Non payé', name: 'Site', declared: 'yes' });
    assert.deepEqual(records[0].data, { status: 'Non payé', name: 'Site' });
    assert.equal(withPending(records, []), records);
  });

  test('a creation is shown first until its file exists; a deletion disappears at once', () => {
    const records = [record('a'), record('b')];
    const create = job('n', '', 'create', { changes: { name: 'Neuf' } });
    const shown = withPending(records, [create, job('a', '', 'delete')]);
    assert.deepEqual(shown.map(item => [item.id, !!item.creating]), [['n', true], ['b', false]]);
    assert.equal(withPending([record('n', { name: 'Neuf', invoiceNumber: 'INV023' })], [create])[0].data.invoiceNumber, 'INV023');
  });

  test('a list read during a save does not undo it', () => {
    const current = [record('new'), record('a', { status: 'Payé' }, 'fresh'), record('gone-in-drive')];
    const list = [record('a', { status: 'Non payé' }, 'old'), record('b'), record('deleted')];
    const merged = mergeLoaded(list, current, new Map([['new', 5], ['a', 5], ['deleted', 5], ['gone-in-drive', 1]]), 3);
    assert.deepEqual(merged.map(item => [item.id, item.base]), [['new', 'base-new'], ['a', 'fresh'], ['b', 'base-b']]);
    assert.equal(mergeLoaded(list, current, new Map([['a', 2]]), 3)[0].base, 'old', 'a reading started after the save is trusted');
  });
});

describe('requests', () => {
  test('an edit lays only what changed over the latest saved version', () => {
    const latest = record('p', { name: 'Site', notes: 'écrit dans Drive', next: 'avant' }, 'latest');
    const request = saveRequest(edit('p', { next: 'après' }), latest)!;
    assert.equal(request.body.base, 'latest');
    assert.deepEqual(request.body.data, { name: 'Site', notes: 'écrit dans Drive', next: 'après' });
  });

  test('a sent invoice only sends its tracking; an unsent one is edited', () => {
    const invoice = record('a', { name: 'Mission', amount: '10.00' });
    const tracking = saveRequest(job('a', 'tracking', 'edit', { fields: { declared: 'yes' } }), invoice)!;
    assert.deepEqual(tracking.body.data, { name: 'Mission', declared: 'yes' });
    assert.equal(tracking.body.update, undefined);
    assert.equal(saveRequest(job('a', 'content', 'edit', { fields: { client: 'B' } }), invoice)!.body.update, 'edit');
  });

  test('a creation carries its own id; a record that is gone gives no request', () => {
    const create = saveRequest(job('n', '', 'create', { fields: { name: 'Neuf' } }), undefined)!;
    assert.equal(create.body.newId, 'n'); assert.equal(create.body.id, undefined); assert.equal(create.body.issue, true);
    assert.equal(saveRequest(job('a'), undefined), null);
    assert.equal(saveRequest(job('a', '', 'delete'), record('a'))!.method, 'DELETE');
  });

  test('a write whose answer was lost is recognised', () => {
    assert.equal(alreadySaved(record('a', { status: 'Payé' }), job('a')), true);
    assert.equal(alreadySaved(record('a', { status: 'Payé', paymentUnconfirmed: 'yes' }), job('a')), false);
    assert.equal(alreadySaved(record('a', { status: 'Non payé', unsent: 'yes' }), job('a', 'Non payé')), false);
    assert.equal(alreadySaved(record('a'), job('a', '', 'declaration')), true);
    assert.equal(alreadySaved(undefined, job('a')), false);
    assert.equal(alreadySaved(undefined, job('a', '', 'delete')), true);
    assert.equal(alreadySaved(record('a'), job('a', '', 'create')), true);
    assert.equal(alreadySaved(record('a', { sendHistory: '["2026-01-02"]' }), job('a', '2026-01-02', 'send')), true);
    assert.equal(alreadySaved(record('a', { reminderHistory: '["2026-12-12"]' }), job('a', '2026-12-12', 'reminder')), true);
    assert.equal(alreadySaved(record('a'), job('a', '2026-12-12', 'reminder')), false);
    assert.equal(alreadySaved(record('p', { next: 'Appeler' }), edit('p', { next: ' Appeler ' })), true);
    assert.equal(alreadySaved(record('p', { next: 'Appeler' }), edit('p', { next: 'Écrire' })), false);
  });

  test('two refused edits of one record keep everything that was typed', () => {
    const first = addFailure([], { job: edit('p', { next: 'Appeler' }), reason: 'un' });
    const both = addFailure(first, { job: edit('p', { notes: 'deux' }), reason: 'deux' });
    assert.equal(both.length, 1); assert.equal(both[0].reason, 'deux');
    assert.deepEqual(both[0].job.fields, { next: 'Appeler', notes: 'deux' });
    assert.equal(addFailure(both, { job: job('p'), reason: 'x' }).length, 2);
  });
});
