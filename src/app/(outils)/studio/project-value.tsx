'use client';

import { useId } from 'react';
import { Plus } from 'lucide-react';
import { parisDate } from '@/lib/studio-invoice-policy';
import { extraType, type GainFacts } from '@/lib/studio-gains';
import { achievementDateText, emptyRate, maxRates, parseRates, ratePeriods, rateStates, type Rate } from '@/lib/studio-project-data';
import { euroText, extraWork, hoursText, perEuroText, settingNumber, type ProjectValue, type ValueStatus } from '@/lib/studio-value';

const statusLabels: Record<Exclude<ValueStatus, 'green' | 'orange' | 'red'>, string> = { open: 'À chiffrer', noRate: 'Tarif à remplir', finished: 'Terminée', untracked: 'Pas suivi' };
export const standingLabels: Record<GainFacts['standing'], string> = { counted: 'Compté', included: 'Compris dans un autre', estimated: 'Estimé', waiting: 'Pas en service', stopped: 'Arrêté', past: 'Plus d’un an', open: 'À chiffrer', extra: 'Hors mission', incomplete: 'À compléter' };
const days = (value: number) => String(Math.round(value * 100) / 100).replace('.', ',');

/** The thresholds choose the colour; the words follow the figure, so that a low threshold never calls a loss profitable. */
const judged = (value: ProjectValue) => value.perEuro! < 1 ? { label: 'Tu coûtes plus', text: ' Tu coûtes plus que ce que tu apportes.' }
  : value.status === 'green' ? { label: 'Rentable pour le client', text: '' } : { label: 'Rentable de peu', text: ' C’est rentable pour lui, mais de peu.' };
/** One sentence that says where the project stands, and what to do about it. */
export function valueSentence(value: ProjectValue): string {
  switch (value.status) {
    case 'red': case 'orange': case 'green': return `Pour 1 € payé, le client récupère ${perEuroText(value.perEuro!)}.${judged(value).text}`;
    case 'open': {
      const left = Math.max(0, value.workedDays - value.measuredDays);
      return left ? `${days(left)} ${left < 2 ? 'jour' : 'jours'} sur ${days(value.workedDays)} ${left < 2 ? 'n’a' : 'n’ont'} pas de gain mesuré. L’alerte attend que ${value.settings.coverage} % des jours en aient un.` : 'Aucun gain mesuré pour le moment. Note aussi les jours passés sur chaque gain.';
    }
    case 'noRate': return 'Ajoute ton tarif accepté pour comparer ce que tu coûtes à ce que tu apportes.';
    case 'finished': return 'Mission terminée : pas d’alerte.';
    default: return 'Le suivi concerne les missions clients. Le type du projet se choisit dans l’onglet Fiche.';
  }
}
export function StatusTag({ value }: { value: ProjectValue }) {
  const { status } = value;
  return <span className="studio-tag" data-value={status}>{status === 'red' || status === 'orange' || status === 'green' ? judged(value).label : statusLabels[status]}</span>;
}

type Props = {
  value: ProjectValue;
  data: Record<string, string>;
  saved: boolean;
  /** The project has changes that are not saved: opening a gain would lose them. */
  dirty: boolean;
  /** Gains being created: they cannot be opened yet. */
  pending: ReadonlySet<string>;
  onChange: (key: string, value: string) => void;
  /** With a type, the form opens on it. */
  onAddGain: (type?: string) => void;
  onOpenGain: (id: string) => void;
};
export default function ProjectValuePanel({ value, data, saved, dirty, pending, onChange, onAddGain, onOpenGain }: Props) {
  const id = useId();
  // What counts first, then the largest amounts.
  const gains = value.facts.filter(gain => gain.data.type !== extraType).sort((a, b) => Number(b.standing === 'counted') - Number(a.standing === 'counted') || (b.perYearCents ?? -Infinity) - (a.perYearCents ?? -Infinity));
  const extras = value.facts.filter(gain => gain.data.type === extraType).sort((a, b) => (b.data.startedAt || '').localeCompare(a.data.startedAt || ''));
  const extra = extraWork(extras);
  const parent = (gain: GainFacts) => value.facts.find(other => other.id === gain.data.includedIn && other.id !== gain.id)?.data.name;
  return <>
    <section className="studio-gains-part studio-earnings" aria-labelledby={`${id}-title`}>
      <div className="studio-value-head"><h3 id={`${id}-title`}>Ce que tu apportes au client</h3><StatusTag value={value}/></div>
      <p>{valueSentence(value)}</p>
      <dl className="studio-earnings-grid">
        <div><dt>Gains mesurés par an</dt><dd>{euroText(value.measuredCents, true)}</dd></div>
        <div><dt>Ton coût prévu par an</dt><dd>{value.costCents === null ? '—' : euroText(value.costCents, true)}</dd></div>
        <div><dt>Récupéré pour 1 € payé</dt><dd>{value.perEuro === null ? '—' : perEuroText(value.perEuro)}</dd></div>
        <div><dt>Jours chiffrés</dt><dd>{days(value.measuredDays)}<small>sur {days(Math.max(value.workedDays, value.measuredDays))} travaillés</small></dd></div>
      </dl>
      <p className="studio-earnings-note">Depuis le début : {euroText(value.soFarCents, true)} apportés, {euroText(value.billedCents, true)} facturés.{value.potentialCents > 0 && ` Estimé, pas compté : ${euroText(value.potentialCents, true)} par an.`}</p>
      <h4>Gains notés</h4>
      {gains.length ? <ul className="studio-earnings-list studio-gain-list">{gains.map(gain => <li key={gain.id}>
        <button type="button" disabled={dirty || pending.has(gain.id)} onClick={() => onOpenGain(gain.id)}><strong>{gain.data.name}</strong><small>{gain.data.type}{gain.data.state && `, ${gain.data.state}`}{parent(gain) && `, déjà compris dans « ${parent(gain)} »`}</small></button>
        <span>{gain.perYearCents === null ? '' : `${euroText(gain.perYearCents, true)} ${gain.data.period === 'une fois' ? 'une fois' : 'par an'}`}</span>
        <span className="studio-tag" data-value={gain.standing === 'counted' ? 'green' : undefined}>{standingLabels[gain.standing]}</span>
      </li>)}</ul> : <p>Aucun gain noté pour ce projet.</p>}
      <button type="button" className="studio-secondary studio-figure-add" disabled={!saved || dirty} onClick={() => onAddGain()}><Plus size={16}/> Ajouter un gain</button>
      <h4>Fait en plus, hors mission</h4>
      {extras.length ? <>
        <p>{extra.hours > 0 && `Temps noté : ${hoursText(extra.hours)}. `}Cité dans ton argumentaire, jamais compté comme un gain.</p>
        <ul className="studio-earnings-list studio-gain-list">{extras.map(gain => <li key={gain.id}>
          <button type="button" disabled={dirty || pending.has(gain.id)} onClick={() => onOpenGain(gain.id)}><strong>{gain.data.name}</strong><small>{gain.data.startedAt ? achievementDateText(gain.data.startedAt) : 'Sans date'}</small></button>
          <span>{Number(gain.data.hours) > 0 && hoursText(Number(gain.data.hours))}</span>
          {gain.standing === 'incomplete' && <span className="studio-tag">{standingLabels.incomplete}</span>}
        </li>)}</ul>
      </> : <p>Un déplacement, du service client, un dépannage : note ce que ton tarif ne couvre pas.</p>}
      <button type="button" className="studio-secondary studio-figure-add" disabled={!saved || dirty} onClick={() => onAddGain(extraType)}><Plus size={16}/> Ajouter hors mission</button>
      {(!saved || dirty) && <p>{saved ? 'Enregistre d’abord tes modifications pour ouvrir ou ajouter un gain.' : 'Enregistre le projet pour pouvoir lui ajouter des gains.'}</p>}
    </section>
    <Rates value={value} data={data} onChange={onChange}/>
  </>;
}

function Rates({ value, data, onChange }: Pick<Props, 'value' | 'data' | 'onChange'>) {
  const id = useId();
  const rates = parseRates(data.rates) || [];
  const update = (next: Rate[]) => onChange('rates', next.length ? JSON.stringify(next) : '');
  const change = (index: number, key: keyof Rate, text: string) => update(rates.map((rate, i) => i === index ? { ...rate, [key]: text } : rate));
  const { settings } = value;
  const number = (key: 'daysPerWeek' | 'weeksPerYear' | 'marketRate', label: string, general: string) => <label>{label}
    <input inputMode="decimal" maxLength={10} value={data[key] || ''} placeholder={general} aria-invalid={(!!data[key]?.trim() && settingNumber(key, data[key]) === null) || undefined} onChange={event => onChange(key, event.target.value)}/></label>;
  return <section className="studio-gains-part studio-rates" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Mes tarifs</h3>
    <p>Chaque tarif compte à partir de sa date. Un tarif « visé » sert à ton argumentaire, jamais à l’alerte.</p>
    {rates.map((rate, index) => <fieldset className="studio-rate" key={index}>
      <legend className="sr-only">Tarif {index + 1}</legend>
      <label>À partir du<input type="date" required value={rate.from} onChange={event => change(index, 'from', event.target.value)}/></label>
      <label>Montant en euros<input required inputMode="decimal" maxLength={12} value={rate.amount} placeholder="Ex. 250" onChange={event => change(index, 'amount', event.target.value)}/></label>
      <label>Par<select value={rate.per} onChange={event => change(index, 'per', event.target.value)}>{ratePeriods.map(per => <option key={per} value={per}>{per === 'an' ? 'an (forfait)' : per}</option>)}</select></label>
      <label>État<select value={rate.state} onChange={event => change(index, 'state', event.target.value)}>{rateStates.map(state => <option key={state}>{state}</option>)}</select></label>
      <button type="button" className="studio-figure-remove" aria-label={`Retirer le tarif ${index + 1}`} onClick={() => update(rates.filter((_, i) => i !== index))}>Retirer</button>
    </fieldset>)}
    {rates.length < maxRates && <button type="button" className="studio-secondary studio-figure-add" onClick={() => update([...rates, emptyRate(parisDate())])}><Plus size={16}/> Ajouter un tarif</button>}
    <div className="studio-form-grid">
      {number('daysPerWeek', 'Jours par semaine', String(settings.daysPerWeek).replace('.', ','))}
      {number('weeksPerYear', 'Semaines par an', String(settings.weeksPerYear))}
      <label>Fin de mission (facultatif)<input type="date" value={data.missionEnd || ''} onChange={event => onChange('missionEnd', event.target.value)}/></label>
      {number('marketRate', 'Prix du marché par jour', settings.marketCents === null ? 'Aucun' : String(settings.marketCents / 100).replace('.', ','))}
    </div>
    <p>Laisse vide pour garder tes réglages généraux, dans la vue d’ensemble.</p>
  </section>;
}
