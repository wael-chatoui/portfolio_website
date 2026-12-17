import { validInvoiceDate } from './studio-invoice-policy';

/** `portfolio: 'yes'` marks a figure that may be shown on the public portfolio; stored only, the public site does not use it yet. */
export type ProjectFigure = { label: string; value: string; unit: string; period: string; source: string; portfolio?: 'yes' | '' };

export const figureUnits = ['€', 'heures', 'jours', '%', 'nombre'];
export const figurePeriods = ['au total', 'par jour', 'par mois', 'par an'];
export const figureSuggestions = ['Argent gagné', 'Argent économisé', 'Temps gagné', 'Nouveaux clients', 'Hausse du chiffre d’affaires'];
export const maxFigures = 30;

export const emptyFigure = (): ProjectFigure => ({ label: '', value: '', unit: '€', period: 'au total', source: '', portfolio: '' });

/** Accepts « 12 000,50 » and returns « 12000.50 », or null when the text is not a number. */
export function figureValue(value: string): string | null {
  const compact = value.replace(/\s/g, '').replace(',', '.');
  return /^-?\d{1,12}(?:\.\d{1,2})?$/.test(compact) ? compact : null;
}

/** Reads the stored or drafted figures; an unfinished row is kept as typed. */
export function parseFigures(raw?: string): ProjectFigure[] | null {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > maxFigures) return null;
    const figures: ProjectFigure[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const { label, value, unit, period, source, portfolio = '' } = item as Record<string, unknown>;
      if (portfolio !== '' && portfolio !== 'yes') return null;
      if (typeof label !== 'string' || typeof value !== 'string' || typeof unit !== 'string' || typeof period !== 'string' || typeof source !== 'string') return null;
      if (label.length > 120 || value.length > 30 || source.length > 500 || !figureUnits.includes(unit) || !figurePeriods.includes(period)) return null;
      figures.push(portfolio === 'yes' ? { label, value, unit, period, source, portfolio } : { label, value, unit, period, source });
    }
    return figures;
  } catch { return null; }
}

/** Returns the figures ready to store, without blank rows, or null when a row is incomplete. */
export function cleanFigures(raw?: string): string | null {
  const figures = parseFigures(raw);
  if (!figures) return null;
  const kept: ProjectFigure[] = [];
  for (const figure of figures) {
    const label = figure.label.trim(); const source = figure.source.trim();
    if (!label && !figure.value.trim() && !source) continue;
    const value = figure.value.trim();
    if (!label || figureValue(value) === null) return null;
    kept.push({ ...figure, label, value, source });
  }
  return kept.length ? JSON.stringify(kept) : '';
}

export function displayFigure(figure: ProjectFigure): string {
  const value = figureValue(figure.value);
  if (value === null) return '';
  const amount = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: figure.unit === '€' && !Number.isInteger(Number(value)) ? 2 : 0, maximumFractionDigits: 2 }).format(Number(value));
  return `${amount}${figure.unit === 'nombre' ? '' : ` ${figure.unit}`} ${figure.period}`;
}

export type Achievement = { date: string; text: string };
export const maxAchievements = 200;
export const maxAchievementText = 500;
const lineBreaks = /[\r\n\u000b\u000c\u0085\u2028\u2029]+/g;

/** Reads the stored or drafted achievements (JSON `[{date,text}]`); an unfinished row is kept as typed. */
export function parseAchievements(raw?: string): Achievement[] | null {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length > maxAchievements) return null;
    const items: Achievement[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const { date, text } = item as Record<string, unknown>;
      if (typeof date !== 'string' || typeof text !== 'string' || date.length > 40 || text.length > maxAchievementText * 2) return null;
      items.push({ date, text });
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
    kept.push({ date, text });
  }
  return kept.length ? JSON.stringify(kept) : '';
}
