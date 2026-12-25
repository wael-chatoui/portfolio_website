import { isCredit, parisDate, supersededInvoiceIds } from './studio-invoice-policy';
import { cancelledInvoiceIds, collectionState, dueCents, invoicePaid, refundsByInvoice } from './studio-collection';
import { invoiceBillingMode, parseLines } from './studio-invoice-lines';

// What a project brought in, computed from the invoices that carry its `projectId`. Pure, safe to import from the UI.
// Counted: issued, real (declared), not replaced by a rectifying invoice. Drafts, fictive and superseded invoices are listed but not counted.
// Billed excludes invoices not sent yet, unless they are already paid. Collected counts the paid ones.
// Credit notes: an invoice counts without what it deducts or what was given back; entirely cancelled, it no longer gives days.

export type RollupInvoice = { id: string; data: Record<string, string> };
export type LinkedInvoiceStatus = 'draft' | 'superseded' | 'fictive' | 'unsent' | 'paid' | 'settled' | 'unconfirmed' | 'late' | 'due';
export type LinkedInvoice = { id: string; invoiceNumber: string; name: string; issueDate: string; amountCents: number | null; status: LinkedInvoiceStatus; counted: boolean };
export type ProjectRollup = {
  billedCents: number;
  collectedCents: number;
  /** Number of invoices behind the billed amount. */
  billedCount: number;
  /** Issued invoices left out because « À déclarer » is not ticked. */
  undeclaredCents: number;
  undeclaredCount: number;
  /** Days summed from the quantity of the daily lines of the counted invoices. */
  computedDays: number;
  /** `workedDays` (key `tempsCorrige`) when the owner set one. */
  correctedDays: number | null;
  /** The days used: the correction when there is one, else the computed days. */
  keptDays: number;
  /** Billed amount divided by the kept days, or null when they do not cover the same invoices. */
  averagePerDayCents: number | null;
  invoices: LinkedInvoice[];
};

const dayLine = /^\s*jour(?:née)?s?(?:\s|$)/i;
const quantityHundredths = (value: string): number | null => {
  const match = value.trim().match(/^(\d{1,6})(?:[.,](\d{1,2}))?$/);
  return match ? Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0')) : null;
};

/** Parses `workedDays`: a non-negative number, comma accepted; null when empty or invalid. */
export function parseWorkedDays(value?: string): number | null {
  const compact = (value || '').trim().replace(',', '.');
  return /^\d{1,6}(?:\.\d{1,2})?$/.test(compact) ? Number(compact) : null;
}

export function projectRollup(projectId: string, invoices: RollupInvoice[], workedDays?: string, today = parisDate()): ProjectRollup {
  const all = invoices.map(({ id, data }) => ({ id, kind: 'invoice', data }));
  const superseded = supersededInvoiceIds(all); const cancelled = cancelledInvoiceIds(all); const refunds = refundsByInvoice(all);
  const linked = invoices.filter(({ data }) => projectId && data.projectId === projectId && !isCredit(data));
  let billedCents = 0; let collectedCents = 0; let billedCount = 0; let undeclaredCents = 0; let undeclaredCount = 0; let hundredths = 0;
  const list: LinkedInvoice[] = [];
  for (const { id, data } of linked) {
    const state = collectionState(data, today);
    const status: LinkedInvoiceStatus = !data.issuedAt ? 'draft' : superseded.has(id) ? 'superseded' : state === 'fictive' ? 'fictive' : (state as LinkedInvoiceStatus);
    const due = dueCents(data);
    const cents = due === null ? null : due - (refunds.get(id) || 0);
    const counted = status !== 'draft' && status !== 'superseded' && status !== 'fictive';
    const billed = counted && (status !== 'unsent' || invoicePaid(data));
    if (counted && cents !== null && invoicePaid(data)) collectedCents += cents;
    if (status === 'fictive' && cents !== null) { undeclaredCents += cents; undeclaredCount += 1; }
    if (billed) {
      if (cents !== null) { billedCents += cents; billedCount += 1; }
      // Older invoices have no daily mode: their lines named « Journée de travail » are counted too.
      const daily = invoiceBillingMode(data.billingMode) === 'daily';
      if (!cancelled.has(id)) for (const line of (data.items && parseLines(data.items)) || []) if (daily || (!data.billingMode && dayLine.test(line.name))) hundredths += quantityHundredths(line.quantity) ?? 0;
    }
    list.push({ id, invoiceNumber: data.invoiceNumber || '', name: data.name || '', issueDate: data.issueDate || '', amountCents: cents, status, counted: billed });
  }
  list.sort((a, b) => (b.issueDate || '9999').localeCompare(a.issueDate || '9999') || a.invoiceNumber.localeCompare(b.invoiceNumber));
  const computedDays = hundredths / 100;
  const correctedDays = parseWorkedDays(workedDays);
  const keptDays = correctedDays ?? computedDays;
  // A hand-corrected time covers the whole project: dividing only part of its invoices by it would be wrong.
  const comparable = keptDays > 0 && billedCents > 0 && (correctedDays === null || undeclaredCount === 0);
  return { billedCents, collectedCents, billedCount, undeclaredCents, undeclaredCount, computedDays, correctedDays, keptDays, averagePerDayCents: comparable ? Math.round(billedCents / keptDays) : null, invoices: list };
}

// ---------- Text written in the project file ----------

export function euros(cents: number): string {
  const whole = String(Math.floor(Math.abs(cents) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${cents < 0 ? '-' : ''}${whole},${String(Math.abs(cents) % 100).padStart(2, '0')} €`;
}
export function daysText(days: number): string {
  const text = String(days).replace('.', ',');
  return `${text} ${days >= 2 ? 'jours' : 'jour'}`;
}

/** The text of the section "Ce que le projet m'a rapporté", written only when the project itself is saved. */
export function projectGainsSection(rollup: ProjectRollup): string {
  const parts = [
    `Facturé : ${euros(rollup.billedCents)} (${rollup.billedCount} ${rollup.billedCount >= 2 ? 'factures' : 'facture'})`,
    `Encaissé : ${euros(rollup.collectedCents)}`,
    `Temps : ${daysText(rollup.computedDays)} (calculé depuis les lignes de facture)`,
  ];
  if (rollup.averagePerDayCents !== null) parts.push(`Moyenne : ${euros(rollup.averagePerDayCents)} par jour`);
  if (rollup.undeclaredCount) parts.push(`Non comptées car « À déclarer » n'est pas coché : ${euros(rollup.undeclaredCents)} (${rollup.undeclaredCount})`);
  const lines = ['<!-- auto -->', parts.join(' · '), '<!-- /auto -->'];
  if (rollup.correctedDays !== null) lines.push(`Temps retenu : ${daysText(rollup.correctedDays)} (corrigé à la main, clé \`tempsCorrige\`)`);
  return lines.join('\n');
}
