'use client';

import { useId, type ReactNode } from 'react';
import { deadlineMarks, extraType, gainPerYear, gainPeriods, gainProblem, gainProofs, gainStates, gainTypes, gainUnits, incidentMarks, normalizeGain, type GainData, type GainProblem } from '@/lib/studio-gains';
import { euroText } from '@/lib/studio-value';

type Option = { id: string; name: string };
type Props = {
  data: GainData;
  error?: GainProblem;
  projects: Option[];
  /** The other gains of the same project: one of them can already contain this one. */
  siblings: Option[];
  onChange: (key: string, value: string) => void;
};
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const unitLabels: Record<string, string> = { '€': 'euros', $: 'dollars', heures: 'heures', nombre: 'nombre (clients, ventes…)' };
const unitValueLabels: Record<string, string> = { $: 'Un dollar vaut, en euros', heures: 'Une heure coûte au client, en euros', nombre: 'Une unité vaut, en euros' };

type ControlProps = { 'data-field': string; 'aria-invalid'?: true; 'aria-describedby'?: string };
function Field({ name, label, wide, error, children }: { name: string; label: string; wide?: boolean; error?: GainProblem; children: (props: ControlProps) => ReactNode }) {
  const id = useId();
  const wrong = error?.field === name;
  return <label className={wide ? 'wide' : undefined}>{label}
    {children({ 'data-field': name, ...(wrong ? { 'aria-invalid': true, 'aria-describedby': id } : {}) })}
    {wrong && <small className="studio-field-error" id={id} role="alert">{error.message}</small>}
  </label>;
}

/** What the figures typed so far give, and whether the totals will take them. */
function Result({ data }: { data: GainData }) {
  const year = gainPerYear(data);
  const once = data.period === 'une fois';
  const note = gainProblem(data) ? 'Pas encore complet : rien n’est compté pour le moment.' : data.proof === 'à chiffrer' ? 'À chiffrer : rien n’est compté pour le moment.'
    : data.state === 'arrêté' ? 'Arrêté : gardé dans l’historique, plus dans les totaux.'
      : data.proof === 'estimé' ? 'Estimé : affiché à part, jamais dans les totaux.'
        : data.state === 'prévu' ? 'Mesuré : compté dès sa mise en service.' : 'Mesuré et en service : compté dans les totaux.';
  return <div className="studio-gain-result wide" role="status">
    {data.proof !== 'à chiffrer' && <strong>{year ? `${euroText(year.all, true)} ${once ? 'une fois' : 'par an'}` : 'Remplis avant et après pour voir le résultat'}</strong>}
    {year && year.all !== year.mine && <span>dont ta part : {euroText(year.mine, true)}</span>}
    {year && year.all < 0 && <span className="studio-revenue-warning">Le client y perd : vérifie avant et après.</span>}
    <small>{note}</small>
  </div>;
}

export default function GainEditor({ data, error, projects, siblings, onChange }: Props) {
  const field = { error };
  const text = (key: string) => ({ value: data[key] || '', onChange: (event: { target: { value: string } }) => onChange(key, event.target.value) });
  const options = (values: string[], empty?: string) => <>{empty !== undefined && <option value="">{empty}</option>}{values.map(value => <option key={value} value={value}>{capital(value)}</option>)}</>;
  const known = data.proof !== 'à chiffrer';
  const extra = data.type === extraType;
  const approved = !!data.approvedBy?.trim() && !!data.approvedAt;
  const proofFields = ['quote', 'quoteAuthor', 'quoteDate', 'publicOk', 'approvedBy', 'approvedAt'];
  return <div className="studio-gain">
    <div className="studio-form-grid">
      <Field name="name" label={extra ? 'Ce que tu as fait *' : 'Travail qui a apporté le gain *'} wide {...field}>{props => <input {...props} maxLength={120} placeholder={extra ? 'Ex. Installation sur place' : 'Ex. Réponses automatiques allégées'} {...text('name')}/>}</Field>
      <Field name="projectId" label="Projet *" {...field}>{props => <select {...props} {...text('projectId')}><option value="">Choisir…</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select>}</Field>
      <Field name="type" label="Ce que tu as apporté *" {...field}>{props => <select {...props} {...text('type')}>{options(gainTypes)}</select>}</Field>
      {extra && <>
        <Field name="startedAt" label="Fait le *" {...field}>{props => <input {...props} type="date" {...text('startedAt')}/>}</Field>
        <Field name="hours" label="Temps passé, en heures" {...field}>{props => <input {...props} inputMode="decimal" maxLength={10} placeholder="Ex. 2 ou 0,5" {...text('hours')}/>}</Field>
        <p className="studio-gain-help wide">Ce que ton tarif ne couvre pas : un déplacement, un appel, un dépannage. Cité dans ton argumentaire, jamais compté comme un gain.</p>
      </>}
    </div>

    {!extra && <>
    <h3>Le chiffre</h3>
    <div className="studio-form-grid">
      <Field name="proof" label="Preuve" {...field}>{props => <select {...props} {...text('proof')}>{options(gainProofs)}</select>}</Field>
      <Field name="share" label="Ta part, en % (vide : 100)" {...field}>{props => <input {...props} inputMode="numeric" maxLength={5} placeholder="100" {...text('share')}/>}</Field>
      {known && <>
        <Field name="before" label="Avant ton travail" {...field}>{props => <input {...props} inputMode="decimal" maxLength={30} placeholder="Ex. 1 500" {...text('before')}/>}</Field>
        <Field name="after" label="Après ton travail" {...field}>{props => <input {...props} inputMode="decimal" maxLength={30} placeholder="Ex. 900" {...text('after')}/>}</Field>
        <Field name="unit" label="Unité" {...field}>{props => <select {...props} disabled={data.type === 'Temps gagné'} {...text('unit')}>{gainUnits.filter(unit => (unit === 'heures') === (data.type === 'Temps gagné')).map(unit => <option key={unit} value={unit}>{unitLabels[unit]}</option>)}</select>}</Field>
        <Field name="period" label="Période" {...field}>{props => <select {...props} {...text('period')}>{options(gainPeriods)}</select>}</Field>
        {unitValueLabels[data.unit] && <Field name="unitValue" label={unitValueLabels[data.unit]} wide {...field}>{props => <input {...props} inputMode="decimal" maxLength={20} placeholder={data.unit === '$' ? 'Ex. 0,92' : 'Ex. 25'} {...text('unitValue')}/>}</Field>}
      </>}
      <Result data={normalizeGain(data)}/>
      {data.proof === 'mesuré' && <>
        <Field name="measuredAt" label="Date de la mesure" {...field}>{props => <input {...props} type="date" {...text('measuredAt')}/>}</Field>
        <Field name="method" label="Comment tu l’as mesuré" wide {...field}>{props => <textarea {...props} rows={2} maxLength={1000} placeholder="Ex. sept jours avant et sept jours après, dans le journal des dépenses" {...text('method')}/>}</Field>
      </>}
    </div>

    <h3>Le travail</h3>
    <div className="studio-form-grid">
      <Field name="state" label="État" {...field}>{props => <select {...props} {...text('state')}>{options(gainStates)}</select>}</Field>
      <Field name="workDays" label="Jours passés dessus" {...field}>{props => <input {...props} inputMode="decimal" maxLength={10} placeholder="Ex. 2 ou 0,5" {...text('workDays')}/>}</Field>
      {data.state !== 'prévu' && <>
        <Field name="startedAt" label="Mis en service le" {...field}>{props => <input {...props} type="date" {...text('startedAt')}/>}</Field>
        <Field name="endedAt" label={data.state === 'arrêté' ? 'Arrêté le' : 'S’arrête le (facultatif)'} {...field}>{props => <input {...props} type="date" {...text('endedAt')}/>}</Field>
      </>}
      <Field name="deadline" label="Délai" {...field}>{props => <select {...props} {...text('deadline')}>{options(deadlineMarks, 'Non noté')}</select>}</Field>
      <Field name="incident" label="Après la mise en ligne" {...field}>{props => <select {...props} {...text('incident')}>{options(incidentMarks, 'Non noté')}</select>}</Field>
      {(siblings.length > 0 || data.includedIn) && <Field name="includedIn" label="Déjà compris dans un autre gain" wide {...field}>{props => <select {...props} {...text('includedIn')}><option value="">Non</option>{siblings.map(gain => <option key={gain.id} value={gain.id}>{gain.name}</option>)}{data.includedIn && !siblings.some(gain => gain.id === data.includedIn) && <option value={data.includedIn}>Gain introuvable</option>}</select>}</Field>}
    </div>
    </>}

    <details key={proofFields.includes(error?.field || '') ? 'fix' : 'rest'} className="studio-gain-more" open={proofFields.some(key => data[key]) || proofFields.includes(error?.field || '') || undefined}>
      <summary>Avis et accord du client</summary>
      <div className="studio-form-grid">
        <Field name="quote" label="Son avis, mot pour mot" wide {...field}>{props => <textarea {...props} rows={2} maxLength={1000} {...text('quote')}/>}</Field>
        <Field name="quoteAuthor" label="Donné par" {...field}>{props => <input {...props} maxLength={120} {...text('quoteAuthor')}/>}</Field>
        <Field name="quoteDate" label="Le" {...field}>{props => <input {...props} type="date" {...text('quoteDate')}/>}</Field>
        <Field name="approvedBy" label="Accord pour le portfolio donné par" {...field}>{props => <input {...props} maxLength={120} {...text('approvedBy')}/>}</Field>
        <Field name="approvedAt" label="Accord donné le" {...field}>{props => <input {...props} type="date" {...text('approvedAt')}/>}</Field>
        <label className="studio-check wide"><input type="checkbox" data-field="publicOk" disabled={!approved && data.publicOk !== 'yes'} checked={data.publicOk === 'yes'} onChange={event => onChange('publicOk', event.target.checked ? 'yes' : '')}/> Affichable sur le portfolio public</label>
        <p className="studio-gain-help wide">{approved ? 'Le portfolio ne change pas tout seul : demande à Claude de préparer la mise en ligne.' : 'Note d’abord qui a donné son accord, et à quelle date.'}</p>
      </div>
    </details>

    <div className="studio-form-grid"><Field name="notes" label="Notes" wide {...field}>{props => <textarea {...props} rows={3} maxLength={4000} {...text('notes')}/>}</Field></div>
  </div>;
}
