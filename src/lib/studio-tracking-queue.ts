// Background saving of the invoice tracking (payment, declaration): the page shows a change at once and the queue sends it.
// Two changes on one invoice are sent one after the other, because each write changes the token the next one needs.

export type TrackingUpdate = 'payment' | 'declaration';
export type TrackingJob = {
  /** The invoice. */
  id: string;
  update: TrackingUpdate;
  /** Shown to the user: the invoice number. */
  label: string;
  value: string;
  /** The fields to show while the change is being saved. */
  changes: Record<string, string>;
};
type Queued = { job: TrackingJob; run: (job: TrackingJob) => Promise<void>; running: boolean };

export function createTrackingQueue(limit = 3) {
  let items: Queued[] = [];
  let snapshot: TrackingJob[] = [];
  const listeners = new Set<() => void>();
  const publish = () => { snapshot = items.map(item => item.job); listeners.forEach(listener => listener()); };

  function pump() {
    for (const item of items) {
      if (items.filter(other => other.running).length >= limit) return;
      if (item.running || items.some(other => other.running && other.job.id === item.job.id)) continue;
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
    /** Adds a change. A change of the same kind on the same invoice that was not sent yet is replaced. */
    add(job: TrackingJob, run: (job: TrackingJob) => Promise<void>) {
      items = items.filter(item => item.running || item.job.id !== job.id || item.job.update !== job.update);
      items.push({ job, run, running: false });
      publish();
      pump();
    },
    /** Drops the changes that were not sent yet and returns them. */
    cancelWaiting(): TrackingJob[] {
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

/** The records as the user left them: the saved ones with the pending changes on top. */
export function withPending<T extends { id: string; data: Record<string, string> }>(records: T[], jobs: TrackingJob[]): T[] {
  if (!jobs.length) return records;
  return records.map(record => {
    const own = jobs.filter(job => job.id === record.id);
    return own.length ? { ...record, data: Object.assign({}, record.data, ...own.map(job => job.changes)) as T['data'] } : record;
  });
}

/** True when a record already holds what a change asked for (the answer was lost, not the write). */
export function alreadySaved(data: Record<string, string> | undefined, job: TrackingJob): boolean {
  if (!data) return false;
  return job.update === 'declaration'
    ? (data.declared || '') === job.value
    : data.status === job.value && data.paymentUnconfirmed !== 'yes' && data.unsent !== 'yes';
}
