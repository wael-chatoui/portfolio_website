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
