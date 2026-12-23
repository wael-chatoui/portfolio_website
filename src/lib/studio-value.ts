import { validInvoiceDate } from './studio-invoice-policy';
import { decimalText, gainTotals, type GainFacts, type GainItem } from './studio-gains';
import { achievementDateText, parseAchievements, parseRates, type Rate } from './studio-project-data';
import { projectRollup, type RollupInvoice } from './studio-project-rollup';

// What the owner brings to a client against what the client pays. Pure, safe to import from the UI.
// The comparison looks at the next twelve months: gains measured and in service, against the accepted rates times the planned days.

export type ValueSettings = {
  /** Euros brought for one euro paid: red below `red`, orange below `orange`. */
  red: number; orange: number;
  /** Share of the worked days that must have a measured gain before a project is judged, in percent. */
  coverage: number;
  daysPerWeek: number; weeksPerYear: number;
  /** Day rate of the market in cents, or null until the owner sets one. */
  marketCents: number | null; marketSource: string; marketDate: string;
  /** Euros for one dollar, proposed in the form of a gain. */
  dollarValue: string;
};
/** Fields of the billing profile that hold the settings, with the default and the accepted range of each number. */
export const valueNumbers = {
  alertRed: { default: 1, min: 0.01, max: 100, decimals: 2 },
  alertOrange: { default: 2, min: 0.01, max: 100, decimals: 2 },
  alertCoverage: { default: 50, min: 0, max: 100, decimals: 0 },
  daysPerWeek: { default: 5, min: 0.1, max: 7, decimals: 2 },
  weeksPerYear: { default: 47, min: 1, max: 53, decimals: 0 },
  marketRate: { default: null, min: 1, max: 100000, decimals: 2 },
  dollarValue: { default: null, min: 0.01, max: 100, decimals: 6 },
} as const;
export type ValueNumber = keyof typeof valueNumbers;

/** The number typed in a setting, or null when it is empty, unreadable or out of range. */
export function settingNumber(field: ValueNumber, value?: string): number | null {
  const { min, max, decimals } = valueNumbers[field];
  const text = value ? decimalText(value, decimals || 1) : null;
  const number = text === null ? NaN : Number(text);
  return number >= min && number <= max && (decimals > 0 || Number.isInteger(number)) ? number : null;
}
/** The first setting that cannot be used, or null. Empty settings take their default. */
export function valueSettingsProblem(data: Record<string, string>): { field: string; message: string } | null {
  for (const field of Object.keys(valueNumbers) as ValueNumber[]) if (data[field] && settingNumber(field, data[field]) === null) return { field, message: `Saisis un nombre entre ${String(valueNumbers[field].min).replace('.', ',')} et ${valueNumbers[field].max}.` };
  if (data.marketDate && !validInvoiceDate(data.marketDate)) return { field: 'marketDate', message: 'Saisis une date valide.' };
  const settings = valueSettings(data);
  return settings.orange < settings.red ? { field: 'alertOrange', message: 'Le seuil orange ne peut pas être plus bas que le seuil rouge.' } : null;
}
export function valueSettings(profile: Record<string, string> | null): ValueSettings {
  const number = <F extends ValueNumber>(field: F) => settingNumber(field, profile?.[field]) ?? valueNumbers[field].default;
  const market = number('marketRate');
  return {
    red: number('alertRed')!, orange: number('alertOrange')!, coverage: number('alertCoverage')!, daysPerWeek: number('daysPerWeek')!, weeksPerYear: number('weeksPerYear')!,
    marketCents: market === null ? null : Math.round(market * 100), marketSource: profile?.marketSource || '', marketDate: profile?.marketDate || '', dollarValue: profile?.dollarValue || '',
  };
}
/** The settings of one project: its own days, weeks and market rate win over the general ones. */
export function projectSettings(project: Record<string, string>, settings: ValueSettings): ValueSettings {
  const market = settingNumber('marketRate', project.marketRate);
  return {
    ...settings,
    daysPerWeek: settingNumber('daysPerWeek', project.daysPerWeek) ?? settings.daysPerWeek,
    weeksPerYear: settingNumber('weeksPerYear', project.weeksPerYear) ?? settings.weeksPerYear,
    ...(market === null ? {} : { marketCents: Math.round(market * 100), marketSource: '', marketDate: '' }),
  };
}

// ---------- Cost ----------

const day = 86400000;
const dayNumber = (value: string) => Math.round(Date.parse(value + 'T00:00:00Z') / day);
const daysPerYear = (settings: ValueSettings) => settings.daysPerWeek * settings.weeksPerYear;

/** What a rate costs over twelve full months, in cents. */
export function rateYearCents(rate: Pick<Rate, 'amount' | 'per'>, settings: ValueSettings): number {
  const amount = Number(decimalText(rate.amount) ?? NaN) * 100;
  return Math.round(rate.per === 'jour' ? amount * daysPerYear(settings) : rate.per === 'mois' ? amount * 12 : amount);
}
/** The same rate for one worked day, in cents. */
export const rateDayCents = (rate: Pick<Rate, 'amount' | 'per'>, settings: ValueSettings): number => Math.round(rateYearCents(rate, settings) / daysPerYear(settings));

const usable = (rates: Rate[], state: string) => rates.filter(rate => rate.state === state && validInvoiceDate(rate.from) && Number(decimalText(rate.amount)) > 0).sort((a, b) => a.from.localeCompare(b.from));
/** The accepted rate in force that day, else the next one to come. */
export function currentRate(rates: Rate[], today: string): Rate | null {
  const accepted = usable(rates, 'accepté');
  return accepted.filter(rate => rate.from <= today).at(-1) || accepted[0] || null;
}
/** The rate the owner wants to reach: the latest target. */
export const targetRate = (rates: Rate[]): Rate | null => usable(rates, 'visé').at(-1) || null;

/** What the client is expected to pay over the next twelve months, following the dated rates until the end of the mission. Null without an accepted rate. */
export function plannedCost(rates: Rate[], missionEnd: string, settings: ValueSettings, today: string): number | null {
  const accepted = usable(rates, 'accepté');
  if (!accepted.length) return null;
  const start = dayNumber(today);
  const stop = Math.min(start + 365, validInvoiceDate(missionEnd) ? dayNumber(missionEnd) + 1 : Infinity);
  let cents = 0;
  accepted.forEach((rate, index) => {
    const from = Math.max(start, dayNumber(rate.from));
    const to = Math.min(stop, accepted[index + 1] ? dayNumber(accepted[index + 1].from) : Infinity);
    if (to > from) cents += rateYearCents(rate, settings) * (to - from) / 365;
  });
  return Math.round(cents);
}

// ---------- Balance of a project ----------

/** `open`: not enough days have a measured gain to judge. `noRate`: no accepted rate. `finished` and `untracked` never raise an alert. */
export type ValueStatus = 'green' | 'orange' | 'red' | 'open' | 'noRate' | 'finished' | 'untracked';
export type ProjectValue = {
  status: ValueStatus;
  measuredCents: number; potentialCents: number; soFarCents: number;
  costCents: number | null; billedCents: number;
  /** Euros brought for one euro paid over the next twelve months, or null without a cost. */
  perEuro: number | null;
  workedDays: number; measuredDays: number;
  /** Share of the worked days with a measured gain, from 0 to 1. */
  coverage: number;
  facts: GainFacts[];
  settings: ValueSettings;
  rate: Rate | null; target: Rate | null;
};
export const trackedCategory = 'Mission client';

export function projectValue(project: { id?: string; data: Record<string, string> }, gains: GainItem[], invoices: RollupInvoice[], general: ValueSettings, today: string): ProjectValue {
  const { data } = project;
  const settings = projectSettings(data, general);
  const rates = parseRates(data.rates) || [];
  const totals = gainTotals(project.id ? gains.filter(gain => gain.data.projectId === project.id) : [], today);
  const rollup = projectRollup(project.id || '', invoices, data.workedDays, today);
  const costCents = plannedCost(rates, data.missionEnd || '', settings, today);
  const perEuro = costCents ? totals.measuredCents / costCents : null;
  const days = Math.max(rollup.keptDays, totals.measuredDays);
  const coverage = days > 0 ? totals.measuredDays / days : 0;
  const status: ValueStatus = data.category !== trackedCategory ? 'untracked'
    : data.status === 'Terminé' || (validInvoiceDate(data.missionEnd) && data.missionEnd < today) ? 'finished'
      : perEuro === null ? 'noRate'
        : coverage * 100 < settings.coverage ? 'open'
          : perEuro < settings.red ? 'red' : perEuro < settings.orange ? 'orange' : 'green';
  return {
    status, costCents, perEuro, coverage, settings, facts: totals.facts,
    measuredCents: totals.measuredCents, potentialCents: totals.potentialCents, soFarCents: totals.soFarCents, measuredDays: totals.measuredDays,
    billedCents: rollup.billedCents, workedDays: rollup.keptDays, rate: currentRate(rates, today), target: targetRate(rates),
  };
}

// ---------- Reliability ----------

export type Reliability = { deliveries: number; onTime: number; deadlines: number; sound: number; incidents: number };
/** Counts the marks of the achievements and of the gains of a project. Lines without a mark are never counted as good. */
export function reliability(achievements: string | undefined, gains: GainFacts[]): Reliability {
  const items = [...(parseAchievements(achievements) || []), ...gains.filter(gain => gain.data.startedAt).map(gain => ({ deadline: gain.data.deadline, incident: gain.data.incident }))];
  const count = (test: (item: { deadline?: string; incident?: string }) => unknown) => items.filter(test).length;
  return { deliveries: items.length, onTime: count(item => item.deadline === 'tenu'), deadlines: count(item => item.deadline), sound: count(item => item.incident === 'sans panne'), incidents: count(item => item.incident) };
}
export function reliabilityText(value: Reliability): string {
  const parts = [
    value.deadlines ? `${value.onTime} sur ${value.deadlines} dans les délais` : '',
    value.incidents ? `${value.sound} sur ${value.incidents} sans panne après la mise en ligne` : '',
  ].filter(Boolean);
  return parts.join(', ');
}

// ---------- Work done on top of the mission ----------

/** « 1 h 30 », « 45 min », « 2 h ». */
export function hoursText(hours: number): string {
  const minutes = Math.round(hours * 60); const rest = minutes % 60;
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
}
/** The complete « hors mission » facts of a project, oldest first, with the time noted on them. */
export function extraWork(facts: GainFacts[]): { items: GainFacts[]; hours: number } {
  const items = facts.filter(fact => fact.standing === 'extra').sort((a, b) => a.data.startedAt.localeCompare(b.data.startedAt));
  return { items, hours: items.reduce((total, { data }) => total + Number(data.hours || 0), 0) };
}
/** « 4 h 30 », or « au moins 4 h 30 » when some lines have no time. The lines are not counted: one of them can stand for a month of calls. */
export const extraWorkText = ({ items, hours }: ReturnType<typeof extraWork>): string =>
  hours > 0 ? `${items.some(({ data }) => !(Number(data.hours) > 0)) ? 'au moins ' : ''}${hoursText(hours)}` : '';
/** The lines quoted to the client: the latest ones when there are many. */
const maxExtraLines = 12;

// ---------- Pitch for a higher rate ----------

/** `gains`: the measured gains defend the rate. `close`: the client still gets more than what is paid, but not by much. `market`: only the market does. `none`: nothing does yet. */
export type PitchVerdict = 'gains' | 'close' | 'market' | 'none';
export type RateView = { text: string; dayCents: number; yearCents: number; perEuro: number };
export type Pitch = { current: RateView | null; target: RateView; neededCents: number; missingCents: number; marketGapCents: number | null; verdict: PitchVerdict };

const wholeEuros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const exactEuros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
/** Cents without decimals when they are a round number of euros, or when `round` is set. */
export const euroText = (cents: number, round = false): string => (round || cents % 100 === 0 ? wholeEuros : exactEuros).format(cents / 100);
/** What the client gets back for one euro, with its two decimals. Never rounded up to a better figure. */
export const perEuroText = (value: number): string => exactEuros.format(Math.floor(value * 100 + 1e-6) / 100);
export const rateText = (rate: Pick<Rate, 'amount' | 'per'>): string => `${euroText(Math.round(Number(decimalText(rate.amount) ?? 0) * 100))} par ${rate.per}`;

const viewOf = (rate: Pick<Rate, 'amount' | 'per'>, value: ProjectValue): RateView => {
  const yearCents = rateYearCents(rate, value.settings);
  return { text: rateText(rate), dayCents: rateDayCents(rate, value.settings), yearCents, perEuro: value.measuredCents / yearCents };
};
/** Compares the rate in force with the one asked for, or null while the asked rate is not a usable amount. */
export function pitchFor(value: ProjectValue, asked: Pick<Rate, 'amount' | 'per'>): Pitch | null {
  if (!(Number(decimalText(asked.amount)) > 0)) return null;
  const target = viewOf(asked, value);
  const neededCents = Math.round(target.yearCents * value.settings.orange);
  const marketGapCents = value.settings.marketCents === null ? null : value.settings.marketCents - target.dayCents;
  return {
    target, neededCents, marketGapCents, current: value.rate ? viewOf(value.rate, value) : null, missingCents: Math.max(0, neededCents - value.measuredCents),
    verdict: target.perEuro >= Math.max(1, value.settings.orange) ? 'gains' : target.perEuro >= Math.max(1, value.settings.red) ? 'close' : marketGapCents !== null && marketGapCents > 0 ? 'market' : 'none',
  };
}

/**
 * Plain text to paste for the client: only facts that can be checked, never an estimate.
 * What the client gets back is quoted when it covers the price, and the market when the rate is not above it; the screen always shows both.
 */
export function pitchText(pitch: Pitch, value: ProjectValue, marks: Reliability): string {
  const { settings } = value;
  const shown = value.facts.filter(fact => fact.standing === 'counted').sort((a, b) => b.nextYearCents - a.nextYearCents);
  const quotes = value.facts.filter(fact => fact.data.quote);
  const extra = extraWork(value.facts); const extraTime = extraWorkText(extra); const older = extra.items.length - maxExtraLines;
  const date = (iso?: string) => iso ? achievementDateText(iso) : '';
  const lines = [
    ...(pitch.current ? [`Tarif actuel : ${pitch.current.text}, soit ${euroText(pitch.current.yearCents, true)} par an.`] : []),
    `Tarif visé : ${pitch.target.text}, soit ${euroText(pitch.target.yearCents, true)} par an.`,
    ...(shown.length ? [
      `Gains mesurés et en service : ${euroText(value.measuredCents, true)} par an.`,
      ...shown.map(({ data, perYearCents }) => `- ${data.name} : ${euroText(perYearCents!, true)} ${data.period === 'une fois' ? 'une fois' : 'par an'}. Mesuré le ${date(data.measuredAt)} : ${data.method}`),
      ...(pitch.target.perEuro >= 1 ? [`Au tarif visé, le client récupère ${perEuroText(pitch.target.perEuro)} pour 1 € payé.`] : []),
    ] : []),
    ...(pitch.marketGapCents !== null && pitch.marketGapCents >= 0 ? [`Prix du marché : ${euroText(settings.marketCents!)} par jour${settings.marketSource || settings.marketDate ? ` (${[settings.marketSource, settings.marketDate && `relevé le ${date(settings.marketDate)}`].filter(Boolean).join(', ')})` : ''}. ${pitch.marketGapCents > 0 ? `Le tarif visé est ${euroText(pitch.marketGapCents)} en dessous.` : 'Le tarif visé est au même niveau.'}`] : []),
    ...(reliabilityText(marks) ? [`Fiabilité : ${reliabilityText(marks)}.`] : []),
    ...(extra.items.length ? [
      `Fait en plus, hors mission${extraTime ? ` (${extraTime})` : ''} :`,
      ...(older > 0 ? [`- ${older} plus ${older > 1 ? 'anciennes' : 'ancienne'}`] : []),
      ...extra.items.slice(-maxExtraLines).map(({ data }) => `- ${date(data.startedAt)} : ${data.name}${data.hours ? ` (${hoursText(Number(data.hours))})` : ''}`),
    ] : []),
    ...quotes.map(({ data }) => `Avis du client : « ${data.quote} » (${[data.quoteAuthor, date(data.quoteDate)].filter(Boolean).join(', ')})`),
  ];
  return lines.join('\n');
}
