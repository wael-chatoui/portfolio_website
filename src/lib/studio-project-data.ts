import { validInvoiceDate } from './studio-invoice-policy';
import { deadlineMarks, decimalText, incidentMarks } from './studio-gains';

// ---------- Rates ----------

/** What the owner is paid on a project from a given day. `accepté` feeds the forecast; `visé` is a target, used by the pitch only. */
export type Rate = { from: string; amount: string; per: string; state: string };
export const ratePeriods = ['jour', 'mois', 'an'];
export const rateStates = ['accepté', 'visé'];
export const maxRates = 40;
export const emptyRate = (from: string): Rate => ({ from, amount: '', per: 'jour', state: 'accepté' });

/** Reads the stored or drafted rates; an unfinished row is kept as typed. */
export function parseRates(raw?: string): Rate[] | null {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > maxRates) return null;
    const rates: Rate[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const { from, amount, per, state } = item as Record<string, unknown>;
      if (typeof from !== 'string' || typeof amount !== 'string' || typeof per !== 'string' || typeof state !== 'string') return null;
      if (from.length > 40 || amount.length > 30 || !ratePeriods.includes(per) || !rateStates.includes(state)) return null;
      rates.push({ from, amount, per, state });
    }
    return rates;
  } catch { return null; }
}

/** Returns the rates ready to store, oldest first and without blank rows, or null when a row has no valid day or amount. */
export function cleanRates(raw?: string): string | null {
  const rates = parseRates(raw);
  if (!rates) return null;
  const kept: Rate[] = [];
  for (const rate of rates) {
    if (!rate.from.trim() && !rate.amount.trim()) continue;
    const from = achievementDate(rate.from); const amount = decimalText(rate.amount);
    if (from?.length !== 10 || amount === null || Number(amount) <= 0) return null;
    kept.push({ ...rate, from, amount });
  }
  kept.sort((a, b) => a.from.localeCompare(b.from));
  return kept.length ? JSON.stringify(kept) : '';
}

// ---------- Achievements ----------

/** `deadline` and `incident` are optional marks: only the marked lines count in the reliability figures. */
export type Achievement = { date: string; text: string; deadline?: string; incident?: string };
export const maxAchievements = 200;
export const maxAchievementText = 500;
/** Only the marks that are set: an achievement without them stays exactly as it was stored before they existed. */
const marks = (deadline?: string, incident?: string) => ({ ...(deadline ? { deadline } : {}), ...(incident ? { incident } : {}) });
const lineBreaks = /[\r\n\u000b\u000c\u0085\u2028\u2029]+/g;

/** Reads the stored or drafted achievements (JSON `[{date,text,deadline?,incident?}]`); an unfinished row is kept as typed. */
export function parseAchievements(raw?: string): Achievement[] | null {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > maxAchievements) return null;
    const items: Achievement[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const { date, text, deadline = '', incident = '' } = item as Record<string, unknown>;
      if (typeof date !== 'string' || typeof text !== 'string' || date.length > 40 || text.length > maxAchievementText * 2) return null;
      if (!['', ...deadlineMarks].includes(deadline as string) || !['', ...incidentMarks].includes(incident as string)) return null;
      items.push({ date, text, ...marks(deadline as string, incident as string) });
    }
    return items;
  } catch { return null; }
}

/** Reads « 02/11/2026 », « 11/2026 », « 2026 » or their ISO forms; returns 2026-11-02, 2026-11 or 2026, or null. */
export function achievementDate(value: string): string | null {
  const text = value.trim();
  const french = text.match(/^(?:(?:(\d{1,2})\/)?(\d{1,2})\/)?(\d{4})$/);
  const iso = french ? [french[3], french[2]?.padStart(2, '0'), french[1]?.padStart(2, '0')].filter(Boolean).join('-') : text;
  if (!/^\d{4}(?:-\d{2}){0,2}$/.test(iso)) return null;
  return validInvoiceDate(iso + '-01-01'.slice(iso.length - 4)) ? iso : null;
}

/** Shows a stored date the French way; a date being typed is left as it is. */
export function achievementDateText(value: string): string {
  return /^\d{4}-\d{2}(?:-\d{2})?$/.test(value) ? value.split('-').reverse().join('/') : value;
}

/** Returns the achievements ready to store: blank rows dropped, text on one line, valid dates (day, month or year); null when a row is incomplete. */
export function cleanAchievements(raw?: string): string | null {
  const items = parseAchievements(raw);
  if (!items) return null;
  const kept: Achievement[] = [];
  for (const item of items) {
    const date = achievementDate(item.date); const text = item.text.replace(lineBreaks, ' ').trim();
    if (!item.date.trim() && !text) continue;
    if (date === null || !text || text.length > maxAchievementText) return null;
    kept.push({ date, text, ...marks(item.deadline, item.incident) });
  }
  return kept.length ? JSON.stringify(kept) : '';
}
