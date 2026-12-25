// Background saving of everything the studio writes: the page shows a change at once and the queue sends it.
// Two changes on one record are sent one after the other, because each write changes the token the next one needs.
import { invoiceSendDates, isCredit } from './studio-invoice-policy';
import { reminderDates, withReminder } from './studio-reminder';

export type RecordKind = 'project' | 'contact' | 'invoice' | 'expense' | 'gain';
/** `base` is the token of the file as last read (never part of `data`). `problem` marks a file to fix in Google Drive. `creating` marks a record shown before its file exists. */
export type RecordItem = { id: string; kind: RecordKind; data: Record<string, string>; updated_at: string; created_at?: string; base: string; problem?: string; driveUrl?: string; pdfMissing?: boolean; creating?: boolean };

export type SaveAction = 'payment' | 'declaration' | 'edit' | 'create' | 'send' | 'reminder' | 'delete' | 'pdf' | 'deduct';
/** How a form changes an existing record: its tracking only (sent invoice), the content of an unsent invoice, an old draft to issue, or any other record. */
export type EditMode = 'tracking' | 'content' | 'issue' | 'record';
export type SaveJob = {
  /** The record. A creation chooses its id, so that sending it twice never creates two files. */
  id: string;
  kind: RecordKind;
  action: SaveAction;
  /** Shown to the user: the invoice number or the name. */
  label: string;
  /** The payment state, « yes » or nothing for the declaration, the send date, the edit mode, or the credit note to deduct (nothing takes it back). */
  value: string;
  /** What was typed in the form: the changed fields of an edit, every field of a creation. */
  fields: Record<string, string>;
  /** The fields to show while the change is being saved. */
  changes: Record<string, string>;
  /** Jobs of one lane are never sent together: invoice numbers are given one at a time. */
  lane?: string;
  confirmUnpaid?: boolean;
  /** What to save next, only once this change is saved: the credit note that leaves with its invoice. */
  follow?: SaveJob;
};
export type SaveFailure = { job: SaveJob; reason: string; field?: string };
type Queued = { job: SaveJob; run: (job: SaveJob) => Promise<void>; running: boolean };

export function createSaveQueue(limit = 3) {
  let items: Queued[] = [];
  let snapshot: SaveJob[] = [];
  const listeners = new Set<() => void>();
  const publish = () => { snapshot = items.map(item => item.job); listeners.forEach(listener => listener()); };
  const tied = (a: SaveJob, b: SaveJob) => a.id === b.id || (!!a.lane && a.lane === b.lane);

  function pump() {
    for (const [index, item] of items.entries()) {
      if (items.filter(other => other.running).length >= limit) return;
      // Order is kept between tied jobs: a later one never overtakes an earlier one.
      if (item.running || items.slice(0, index).some(other => tied(other.job, item.job))) continue;
      item.running = true;
      // `run` reports its own failures; whatever happens, the job leaves the queue.
      void Promise.resolve().then(() => item.run(item.job)).catch(() => undefined).then(() => {
        items = items.filter(other => other !== item);
        publish();
        pump();
      });
    }
  }

  return {
    /** Adds a change. One that was not sent yet is replaced by a newer payment or declaration, completed by a newer edit, and dropped by a deletion. */
    add(job: SaveJob, run: (job: SaveJob) => Promise<void>) {
      const waiting = (item: Queued) => !item.running && item.job.id === job.id;
      let added = job;
      if (job.action === 'delete') items = items.filter(item => !waiting(item));
      else if (job.action === 'payment' || job.action === 'declaration') {
        const older = items.find(item => waiting(item) && item.job.action === job.action);
        if (older?.job.follow) added = { ...job, follow: job.follow || older.job.follow };
        items = items.filter(item => !waiting(item) || item.job.action !== job.action);
      }
      else if (job.action === 'edit') {
        const last = items.filter(item => item.job.id === job.id).at(-1);
        if (last && !last.running && last.job.action === 'edit' && last.job.value === job.value) {
          added = mergeEdits(last.job, job);
          items = items.filter(item => item !== last);
        }
      }
      items.push({ job: added, run, running: false });
      publish();
      pump();
    },
    /** Drops the changes that were not sent yet and returns them. */
    cancelWaiting(): SaveJob[] {
      const dropped = items.filter(item => !item.running).map(item => item.job);
      items = items.filter(item => item.running);
      publish();
      return dropped;
    },
    /** Every change not saved yet, oldest first. The array only changes when the queue does. */
    pending: () => snapshot,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}

const mergeEdits = (older: SaveJob, newer: SaveJob): SaveJob => ({ ...newer, fields: { ...older.fields, ...newer.fields }, changes: { ...older.changes, ...newer.changes } });

/** The records as the user left them: the saved ones with the pending changes on top, without the deleted ones, after the ones being created. */
export function withPending(records: RecordItem[], jobs: SaveJob[]): RecordItem[] {
  if (!jobs.length) return records;
  const deleted = new Set(jobs.filter(job => job.action === 'delete').map(job => job.id));
  const known = new Set(records.map(record => record.id));
  const creating = jobs.filter(job => job.action === 'create' && !known.has(job.id)).reverse()
    .map((job): RecordItem => ({ id: job.id, kind: job.kind, data: job.changes, updated_at: '', base: '', creating: true }));
  return [...creating, ...records.filter(record => !deleted.has(record.id)).map(record => {
    const own = jobs.filter(job => job.id === record.id && job.action !== 'create' && job.action !== 'pdf');
    return own.length ? { ...record, data: Object.assign({}, record.data, ...own.map(job => job.changes)) as RecordItem['data'] } : record;
  })];
}

/**
 * A list read from Google Drive, without undoing what was saved while it was being read:
 * `touched` holds the moment each record was last written, `startedAt` the moment the reading began.
 */
export function mergeLoaded(list: RecordItem[], current: RecordItem[], touched: ReadonlyMap<string, number>, startedAt: number): RecordItem[] {
  const recent = (id: string) => (touched.get(id) || 0) > startedAt;
  const held = new Map(current.map(record => [record.id, record]));
  const read = new Set(list.map(record => record.id));
  return [
    ...current.filter(record => !read.has(record.id) && recent(record.id)),
    ...list.flatMap(record => !recent(record.id) ? [record] : held.has(record.id) ? [held.get(record.id)!] : []),
  ];
}

/** The request of a job, built on the latest saved version of the record: only what the user changed is laid over it. Null when the record is gone. */
export function saveRequest(job: SaveJob, record: RecordItem | undefined): { method: 'POST' | 'DELETE'; body: Record<string, unknown> } | null {
  const { id, kind } = job;
  const invoice = kind === 'invoice';
  if (job.action === 'create') return { method: 'POST', body: { newId: id, kind, data: job.fields, issue: invoice, ...(job.confirmUnpaid ? { confirmUnpaid: true } : {}) } };
  if (!record) return null;
  const { base, data } = record;
  const post = (body: Record<string, unknown>) => ({ method: 'POST' as const, body: { id, base, kind, ...body } });
  switch (job.action) {
    case 'delete': return { method: 'DELETE', body: { id, base } };
    case 'payment': return post({ update: 'payment', data: { name: data.name, status: job.value, ...(job.fields.paidAt ? { paidAt: job.fields.paidAt } : {}), ...(job.fields.paymentMethod ? { paymentMethod: job.fields.paymentMethod } : {}) } });
    case 'declaration': return post({ update: 'declaration', data: { name: data.name, declared: job.value } });
    case 'send': return post({ update: 'send', sentOn: job.value, data: { name: data.name } });
    case 'deduct': return post({ update: 'deduct', creditId: job.value, data: { name: data.name } });
    case 'reminder': return post({ update: 'meta', data: { name: data.name, reminderHistory: withReminder(data, job.value) } });
    case 'edit':
      if (job.value === 'tracking') return post({ issue: true, data: { name: data.name, ...job.fields } });
      return post({ issue: invoice, data: { ...data, ...job.fields }, ...(job.value === 'content' ? { update: 'edit' } : {}), ...(job.confirmUnpaid ? { confirmUnpaid: true } : {}) });
    default: return null;
  }
}

/** True when the saved record already holds what a job asked for (the answer was lost, not the write). */
export function alreadySaved(record: RecordItem | undefined, job: SaveJob): boolean {
  if (job.action === 'delete') return !record;
  if (!record) return false;
  const { data } = record;
  switch (job.action) {
    case 'create': return true;
    case 'payment': return data.status === job.value && data.paymentUnconfirmed !== 'yes' && (data.unsent !== 'yes' || isCredit(data)) && (!job.fields.paidAt || data.paidAt === job.fields.paidAt) && (!job.fields.paymentMethod || data.paymentMethod === job.fields.paymentMethod);
    case 'declaration': return (data.declared || '') === job.value;
    case 'send': return invoiceSendDates(data).includes(job.value);
    case 'deduct': return (data.deductsCreditId || '') === job.value;
    case 'reminder': return reminderDates(data).includes(job.value);
    case 'edit': return (job.value !== 'issue' || !!data.issuedAt) && Object.entries(job.fields).every(([key, value]) => (data[key] || '') === value.trim());
    default: return false;
  }
}

/** Two failures of the same change: the newer one takes the place of the older one. */
export const sameChange = (a: SaveJob, b: SaveJob) => a.id === b.id && a.action === b.action && (!['send', 'reminder'].includes(a.action) || a.value === b.value);

/** Adds a failure. What was typed in two refused edits of one record is kept together. */
export function addFailure(failures: SaveFailure[], failure: SaveFailure): SaveFailure[] {
  const older = failure.job.action === 'edit' ? failures.find(item => sameChange(item.job, failure.job)) : undefined;
  return [...failures.filter(item => !sameChange(item.job, failure.job)), older ? { ...failure, job: mergeEdits(older.job, failure.job) } : failure];
}
