export type ProjectFigure = { label: string; value: string; unit: string; period: string; source: string };

export const figureUnits = ['€', 'heures', 'jours', '%', 'nombre'];
export const figurePeriods = ['au total', 'par jour', 'par mois', 'par an'];
export const figureSuggestions = ['Argent gagné', 'Argent économisé', 'Temps gagné', 'Nouveaux clients', 'Hausse du chiffre d’affaires'];
export const maxFigures = 30;

export const emptyFigure = (): ProjectFigure => ({ label: '', value: '', unit: '€', period: 'au total', source: '' });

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
      const { label, value, unit, period, source } = item as Record<string, unknown>;
      if (typeof label !== 'string' || typeof value !== 'string' || typeof unit !== 'string' || typeof period !== 'string' || typeof source !== 'string') return null;
      if (label.length > 120 || value.length > 30 || source.length > 500 || !figureUnits.includes(unit) || !figurePeriods.includes(period)) return null;
      figures.push({ label, value, unit, period, source });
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
