import { validInvoiceDate } from './studio-invoice-policy';

// A gain: what one piece of work brought to a client, in its own file (Studio/Gains). Pure, safe to import from the UI.
// A gain enters the totals when it is complete, measured and in service. Estimates are shown apart and never added to them.
// Amounts are the share of the owner, in cents.

export type GainData = Record<string, string>;
export type GainItem = { id: string; data: GainData };
export type GainProblem = { field: string; message: string };

/** Work done on top of the mission, such as a trip or customer service: a dated fact with its time, never an amount. */
export const extraType = 'Hors mission';
export const gainTypes = ['Argent économisé', 'Argent gagné', 'Temps gagné', extraType];
export const gainProofs = ['mesuré', 'estimé', 'à chiffrer'];
export const gainStates = ['prévu', 'en service', 'arrêté'];
export const gainUnits = ['€', '$', 'heures', 'nombre'];
export const gainPeriods = ['une fois', 'par jour', 'par semaine', 'par mois', 'par an'];
/** Shared with the achievements of a project: they feed the same reliability count. */
export const deadlineMarks = ['tenu', 'dépassé'];
export const incidentMarks = ['sans panne', 'panne'];

const periodsPerYear: Record<string, number> = { 'une fois': 1, 'par jour': 365, 'par semaine': 52, 'par mois': 12, 'par an': 1 };
const choices: Record<string, string[]> = { type: gainTypes, proof: gainProofs, state: gainStates, unit: gainUnits, period: gainPeriods, deadline: deadlineMarks, incident: incidentMarks, publicOk: ['yes'] };
const decimalFields: Record<string, number> = { before: 2, after: 2, unitValue: 6, workDays: 2, hours: 2 };
/** The fields that describe an amount or its proof: they mean nothing for work done on top of the mission. */
const amountFields = ['proof', 'state', 'endedAt', 'before', 'after', 'unit', 'unitValue', 'period', 'share', 'includedIn', 'workDays', 'measuredAt', 'method', 'deadline', 'incident'];
const dateFields = ['startedAt', 'endedAt', 'measuredAt', 'quoteDate', 'approvedAt'];

/** « 1 500,50 » gives « 1500.50 »; null when the text is not a positive number with at most that many decimals. */
export function decimalText(value: string, decimals = 2): string | null {
  const compact = value.replace(/\s/g, '').replace(',', '.');
  return new RegExp(`^\\d{1,12}(?:\\.\\d{1,${decimals}})?$`).test(compact) ? compact : null;
}

/** The form stored in the file: plain numbers, no value for one unit when the amounts are already in euros, and only the fields that go with the type. */
export function normalizeGain(data: GainData): GainData {
  const result = { ...data };
  for (const [field, decimals] of Object.entries(decimalFields)) if (result[field]) result[field] = decimalText(result[field], decimals) ?? result[field].trim();
  if (result.type === extraType) { for (const field of amountFields) if (result[field]) result[field] = ''; return result; }
  if (result.hours) result.hours = '';
  if (result.share) result.share = result.share.replace('%', '').trim();
  if (result.type === 'Temps gagné') result.unit = 'heures';
  if (result.unit === '€') result.unitValue = '';
  return result;
}

/** A value that cannot be read, whatever the other ones say. A file with such a value is refused. */
export function gainFormatProblem(data: GainData): GainProblem | null {
  for (const [field, values] of Object.entries(choices)) if (data[field] && !values.includes(data[field])) return { field, message: `Valeur inconnue : « ${data[field]} ».` };
  for (const [field, decimals] of Object.entries(decimalFields)) if (data[field] && decimalText(data[field], decimals) === null) return { field, message: 'Saisis un nombre, par exemple 1 500 ou 12,5.' };
  if (data.share && !(/^\d{1,3}$/.test(data.share) && Number(data.share) >= 1 && Number(data.share) <= 100)) return { field: 'share', message: 'Ta part est un pourcentage entier, de 1 à 100.' };
  for (const field of dateFields) if (data[field] && !validInvoiceDate(data[field])) return { field, message: 'Saisis une date valide.' };
  return null;
}

/** What is missing before a gain can be saved, or null when it is complete. */
export function gainProblem(data: GainData): GainProblem | null {
  const problem = gainFormatProblem(data);
  if (problem) return problem;
  const need = (field: string, message: string): GainProblem => ({ field, message });
  if (!data.name?.trim()) return need('name', 'Donne un nom à ce gain.');
  if (!data.projectId) return need('projectId', 'Choisis le projet.');
  if (!data.type) return need('type', 'Choisis ce que tu as apporté.');
  const problemOfType = data.type === extraType ? (data.startedAt ? null : need('startedAt', 'Note le jour où tu l’as fait.')) : amountProblem(data, need);
  if (problemOfType) return problemOfType;
  if (data.quote && !data.quoteAuthor) return need('quoteAuthor', 'Note qui a donné cet avis.');
  if (data.publicOk === 'yes' && (!data.approvedBy || !data.approvedAt)) return need(data.approvedBy ? 'approvedAt' : 'approvedBy', 'Note qui a donné son accord, et à quelle date, avant de montrer ce gain.');
  return null;
}
/** What is missing in the figures and the dates of a gain that carries an amount. */
function amountProblem(data: GainData, need: (field: string, message: string) => GainProblem): GainProblem | null {
  if (!data.proof) return need('proof', 'Dis si le gain est mesuré, estimé ou à chiffrer.');
  if (!data.state) return need('state', 'Dis si le travail est prévu, en service ou arrêté.');
  if (data.proof !== 'à chiffrer') {
    if (!data.before) return need('before', 'Note la valeur avant ton travail.');
    if (!data.after) return need('after', 'Note la valeur après ton travail.');
    if (!data.unit) return need('unit', 'Choisis l’unité.');
    if (!data.period) return need('period', 'Choisis la période.');
    if ((data.type === 'Temps gagné') !== (data.unit === 'heures')) return need('unit', data.unit === 'heures' ? 'Choisis « Temps gagné » pour compter des heures.' : 'Le temps gagné se compte en heures.');
    if (data.unit !== '€' && !(Number(data.unitValue) > 0)) return need('unitValue', data.unit === '$' ? 'Note la valeur d’un dollar en euros.' : data.unit === 'heures' ? 'Note ce qu’une heure coûte au client, en euros.' : 'Note ce que vaut une unité pour le client, en euros.');
  }
  if (data.proof === 'mesuré' && !data.measuredAt) return need('measuredAt', 'Note la date de la mesure.');
  if (data.proof === 'mesuré' && !data.method) return need('method', 'Explique comment tu as mesuré : le client peut te le demander.');
  if (data.state !== 'prévu' && !data.startedAt) return need('startedAt', 'Note la date de mise en service.');
  if (data.state === 'arrêté' && !data.endedAt) return need('endedAt', 'Note la date d’arrêt.');
  if (data.startedAt && data.endedAt && data.endedAt < data.startedAt) return need('endedAt', 'La date d’arrêt est avant la mise en service.');
  return null;
}

// ---------- Amounts ----------

/** Amount of one period for the whole team, in cents, or null without a usable figure. Negative when the client lost. */
function periodCents(data: GainData): number | null {
  if (data.type === extraType || data.proof === 'à chiffrer' || !data.before || !data.after || !periodsPerYear[data.period]) return null;
  // A text that is not a number gives NaN, never zero: no amount is shown while a value is wrong.
  const before = Number(decimalText(data.before) ?? NaN); const after = Number(decimalText(data.after) ?? NaN);
  const unit = data.unit === '€' ? 1 : Number(decimalText(data.unitValue || '', 6) ?? NaN);
  const amount = (data.type === 'Argent gagné' ? after - before : before - after) * unit * 100;
  return Number.isFinite(amount) ? amount : null;
}
export const gainShare = (data: GainData): number => data.share ? Number(data.share) / 100 : 1;
/** What the gain brings over twelve full months: for everyone, then for the owner's share. A one-off gain counts once. */
export function gainPerYear(data: GainData): { all: number; mine: number } | null {
  const cents = periodCents(data);
  if (cents === null) return null;
  const all = cents * periodsPerYear[data.period];
  return { all: Math.round(all), mine: Math.round(all * gainShare(data)) };
}

const dayNumber = (day: string) => Math.round(Date.parse(day + 'T00:00:00Z') / 86400000);

/**
 * counted: complete, measured, in service. included: already inside another counted gain. estimated: not measured.
 * waiting: measured, not in service yet. stopped: ended. past: a one-off gain older than a year. open: no figure yet.
 * extra: work done on top of the mission, never an amount.
 */
export type GainStanding = 'counted' | 'included' | 'estimated' | 'waiting' | 'stopped' | 'past' | 'open' | 'extra' | 'incomplete';
export type GainFacts = {
  id: string;
  data: GainData;
  standing: GainStanding;
  /** Twelve full months at the rate of the gain, whatever its state. */
  perYearCents: number | null;
  /** What it adds to the next twelve months: less than a full year when an end date is set, zero unless counted. */
  nextYearCents: number;
  /** What it has brought since it started, when measured. */
  soFarCents: number;
};
export type GainTotals = { facts: GainFacts[]; measuredCents: number; potentialCents: number; soFarCents: number; measuredDays: number };

function standingOf(data: GainData, today: string): GainStanding {
  if (gainProblem(data)) return 'incomplete';
  if (data.type === extraType) return 'extra';
  if (data.proof === 'à chiffrer') return 'open';
  if (data.state === 'arrêté' || (data.endedAt && data.endedAt < today)) return 'stopped';
  if (data.proof !== 'mesuré') return 'estimated';
  if (data.state !== 'en service' || data.startedAt > today) return 'waiting';
  return data.period === 'une fois' && dayNumber(today) - dayNumber(data.startedAt) >= 365 ? 'past' : 'counted';
}

/** The gains above this one in the « included in » chain, nearest first, or null when the chain comes back on itself. */
export function gainAncestors(id: string, byId: Map<string, GainItem>): string[] | null {
  const chain: string[] = [];
  for (let next = byId.get(id)?.data.includedIn; next && byId.has(next); next = byId.get(next)?.data.includedIn) {
    if (next === id || chain.includes(next)) return null;
    chain.push(next);
  }
  return chain;
}

/** The totals of the gains of one project. A gain included in another one is never added twice. */
export function gainTotals(items: GainItem[], today: string): GainTotals {
  const byId = new Map(items.map(item => [item.id, item]));
  const above = new Map(items.map(item => [item.id, gainAncestors(item.id, byId)]));
  // Two gains included in each other would both vanish from the totals: they are shown as incomplete instead.
  const first = new Map(items.map(item => [item.id, above.get(item.id) ? standingOf(item.data, today) : 'incomplete' as const]));
  const within = (id: string, test: (parent: string) => boolean) => (above.get(id) || []).some(test);
  const facts = items.map(({ id, data }): GainFacts => {
    const perYear = gainPerYear(data)?.mine ?? null;
    let standing = first.get(id)!;
    if (standing === 'counted' && within(id, parent => first.get(parent) === 'counted')) standing = 'included';
    const once = data.period === 'une fois';
    const measured = data.proof === 'mesuré' && ['counted', 'included', 'stopped', 'past'].includes(standing);
    let nextYearCents = 0; let soFarCents = 0;
    if (standing === 'counted' && perYear !== null) {
      const left = once || !data.endedAt ? 365 : Math.min(365, dayNumber(data.endedAt) - dayNumber(today) + 1);
      nextYearCents = Math.round(perYear * left / 365);
    }
    if (measured && standing !== 'included' && perYear !== null) {
      const end = data.endedAt && data.endedAt < today ? data.endedAt : today;
      soFarCents = once ? perYear : Math.round(perYear * Math.max(0, dayNumber(end) - dayNumber(data.startedAt)) / 365);
    }
    return { id, data, standing, perYearCents: perYear, nextYearCents, soFarCents };
  });
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const possible = facts.filter(fact => ['estimated', 'waiting'].includes(fact.standing) && fact.perYearCents !== null);
  const possibleIds = new Set(possible.map(fact => fact.id));
  // An estimate that covers a gain already counted only promises the rest.
  const potentialCents = sum(possible.filter(fact => !within(fact.id, parent => possibleIds.has(parent) || first.get(parent) === 'counted'))
    .map(fact => Math.max(0, fact.perYearCents! - sum(facts.filter(other => other.standing === 'counted' && within(other.id, parent => parent === fact.id)).map(other => other.nextYearCents)))));
  return {
    facts, potentialCents,
    measuredCents: sum(facts.map(fact => fact.nextYearCents)),
    soFarCents: sum(facts.map(fact => fact.soFarCents)),
    measuredDays: sum(facts.filter(fact => fact.data.proof === 'mesuré' && ['counted', 'included', 'stopped', 'past'].includes(fact.standing)).map(fact => Number(fact.data.workDays || 0))),
  };
}
