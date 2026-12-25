import { declaredPayments, periodBounds, type RevenuePeriod } from './studio-collection';
// Estimate of what a micro-entrepreneur pays to the URSSAF on the revenue received in a period.
// Sources, read on 17 December 2026: service-public.fr F36232 (rates) and F11677 (ACRE), bpifrance-creation.fr (training contribution, income tax option).
// Not covered: the chamber tax, the Cipav, the overseas rates and the revenue thresholds.

type UrssafRecord = { id?: string; kind: string; data: Record<string, string> };
export type UrssafActivity = 'bic' | 'bnc';
export const urssafActivities: { key: UrssafActivity; label: string }[] = [
  { key: 'bic', label: 'Commerciale ou artisanale (BIC)' },
  { key: 'bnc', label: 'Libérale (BNC, hors Cipav)' },
];

/** Rates in hundredths of a percent, newest first, each valid from its day until the next one. */
const contributionRates: Record<UrssafActivity, { from: string; rate: number }[]> = {
  bic: [{ from: '', rate: 2120 }],
  bnc: [{ from: '2026-01-01', rate: 2560 }, { from: '', rate: 2460 }],
};
/** Professional training contribution: never reduced by the ACRE. */
const trainingRates: Record<UrssafActivity, number> = { bic: 10, bnc: 20 };
/** « Versement libératoire »: the income tax paid along with the contributions, when chosen. */
const incomeTaxRates: Record<UrssafActivity, number> = { bic: 170, bnc: 220 };
/** Last year whose rates were checked; a later payment uses them too, and the screen says so. */
export const ratesCheckedYear = 2026;

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

/** Last day of the ACRE: the end of the third calendar quarter after the one in which the activity started. */
export function acreEndDate(activityStart: string): string | null {
  if (!isoDate.test(activityStart)) return null;
  const quarter = Math.floor((Number(activityStart.slice(5, 7)) - 1) / 3);
  return new Date(Date.UTC(Number(activityStart.slice(0, 4)), (quarter + 4) * 3, 0)).toISOString().slice(0, 10);
}

export type UrssafSettings = { activity: UrssafActivity; acreStart: string; incomeTax: boolean };
/** Settings kept in the billing profile, or null until the activity is chosen. */
export function urssafSettings(profile: Record<string, string> | null): UrssafSettings | null {
  const activity = urssafActivities.find(item => item.key === profile?.urssafActivity)?.key;
  if (!profile || !activity) return null;
  return { activity, acreStart: profile.acre === 'yes' && isoDate.test(profile.activityStart || '') ? profile.activityStart : '', incomeTax: profile.incomeTaxOption === 'yes' };
}

/** Total rate on a payment received that day, in hundredths of a percent. */
export function urssafRate(settings: UrssafSettings, day: string): { rate: number; acre: boolean } {
  const full = contributionRates[settings.activity].find(item => day >= item.from)!.rate;
  const acreEnd = acreEndDate(settings.acreStart);
  const acre = !!acreEnd && day <= acreEnd;
  // The reduction went from 50 % to 25 % for activities started from 1 July 2026 (decree 2026-69).
  const contributions = !acre ? full : full * (settings.acreStart < '2026-07-01' ? 50 : 75) / 100;
  return { rate: contributions + trainingRates[settings.activity] + (settings.incomeTax ? incomeTaxRates[settings.activity] : 0), acre };
}

/** Estimate in cents for a period, with one line per rate met in it (the oldest payments first). */
export function urssafEstimate(records: UrssafRecord[], period: RevenuePeriod, today: string, settings: UrssafSettings) {
  const { from, to } = periodBounds(period, today);
  const lines: { rate: number; acre: boolean; revenue: number; due: number }[] = [];
  let unchecked = false;
  for (const { day, cents } of declaredPayments(records, from, to).sort((a, b) => a.day.localeCompare(b.day))) {
    const { rate, acre } = urssafRate(settings, day);
    if (Number(day.slice(0, 4)) > ratesCheckedYear) unchecked = true;
    const line = lines.find(item => item.rate === rate && item.acre === acre);
    if (line) line.revenue += cents; else lines.push({ rate, acre, revenue: cents, due: 0 });
  }
  for (const line of lines) line.due = Math.round(line.revenue * line.rate / 10000);
  return { total: lines.reduce((sum, line) => sum + line.due, 0), lines, unchecked };
}

// ---------- What was declared ----------

type Period = { from: string; to: string };
/** What the owner declared for a finished month or quarter, kept in the billing profile. */
export type UrssafDeclaration = Period & { cents: number; on: string };
/** Two years of months. The whole text stays under 2000 characters: the version before this one refuses a profile with a longer unknown field. */
const keptDeclarations = 24;
const newestFirst = (a: Period, b: Period) => b.to.localeCompare(a.to) || b.from.localeCompare(a.from);
const samePeriod = (a: Period, b: Period) => a.from === b.from && a.to === b.to;

/** The newest period first. An entry broken by hand in Drive is left aside. */
export function urssafDeclarations(raw?: string): UrssafDeclaration[] {
  let list: unknown;
  try { list = JSON.parse(raw || '[]'); } catch { return []; }
  return (Array.isArray(list) ? list : []).filter((note): note is UrssafDeclaration =>
    [note?.from, note?.to, note?.on].every(day => typeof day === 'string' && isoDate.test(day)) && note.from <= note.to && Number.isSafeInteger(note.cents) && note.cents >= 0).sort(newestFirst);
}
/** The text to store after a period is declared, or declared again with another amount. */
export const withDeclaration = (raw: string | undefined, note: UrssafDeclaration): string =>
  JSON.stringify([...urssafDeclarations(raw).filter(other => !samePeriod(other, note)), note].sort(newestFirst).slice(0, keptDeclarations));
export const withoutDeclaration = (raw: string | undefined, period: Period): string => JSON.stringify(urssafDeclarations(raw).filter(note => !samePeriod(note, period)));

/** The finished period to declare: the one on screen, else the last month or the last quarter, as the last time. */
export function periodToDeclare(shown: RevenuePeriod, notes: UrssafDeclaration[], today: string): Period {
  if (shown === 'previousMonth' || shown === 'previousQuarter') return periodBounds(shown, today);
  const monthly = notes.length > 0 && notes[0].from.slice(0, 7) === notes[0].to.slice(0, 7);
  return periodBounds(monthly ? 'previousMonth' : 'previousQuarter', today);
}
/** The note of exactly that period, or `overlap` when another one covers a part of it. */
export function declarationOf(period: Period, notes: UrssafDeclaration[]): UrssafDeclaration | 'overlap' | null {
  return notes.find(note => samePeriod(note, period)) || (notes.some(note => note.from <= period.to && note.to >= period.from) ? 'overlap' : null);
}
/** What the invoices give for a period today. */
export const receivedIn = (records: UrssafRecord[], { from, to }: Period): number => declaredPayments(records, from, to).reduce((sum, payment) => sum + payment.cents, 0);
/** Declared periods whose invoices give another total today. Less than one euro is a rounding, not a change. */
export const declarationGaps = (records: UrssafRecord[], notes: UrssafDeclaration[]): (UrssafDeclaration & { now: number })[] =>
  notes.map(note => ({ ...note, now: receivedIn(records, note) })).filter(({ cents, now }) => Math.abs(now - cents) >= 100);
