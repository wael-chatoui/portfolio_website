'use client';

import { Plus } from 'lucide-react';
import { deadlineMarks, incidentMarks } from '@/lib/studio-gains';
import { achievementDate, achievementDateText, maxAchievements, maxAchievementText, parseAchievements, type Achievement } from '@/lib/studio-project-data';
import { parisDate } from '@/lib/studio-invoice-policy';

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default function ProjectAchievements({ value, onChange }: { value?: string; onChange: (value: string) => void }) {
  const items = parseAchievements(value) || [];
  const update = (next: Achievement[]) => onChange(next.length ? JSON.stringify(next) : '');
  const change = (index: number, key: keyof Achievement, text: string) =>
    update(items.map((item, i) => i === index ? { ...item, [key]: text } : item));
  const mark = (item: Achievement, index: number, key: 'deadline' | 'incident', label: string, values: string[]) => <label>{label}
    <select value={item[key] || ''} onChange={event => change(index, key, event.target.value)}><option value="">Non noté</option>{values.map(option => <option key={option} value={option}>{capital(option)}</option>)}</select></label>;
  return <div className="studio-achievements">
    <p>Note ce que tu as livré ou obtenu, avec sa date : le jour, le mois (11/2026) ou l’année (2026). Une ligne par réalisation. Le délai et les pannes prouvent ta fiabilité : seules les lignes notées comptent.</p>
    {items.map((item, index) => <fieldset className="studio-achievement" key={index}>
      <legend className="sr-only">Réalisation {index + 1}</legend>
      <label>Date<input required maxLength={10} value={achievementDateText(item.date)} placeholder="02/11/2026" aria-invalid={(!!item.date && achievementDate(item.date) === null) || undefined} onChange={event => change(index, 'date', event.target.value)}/></label>
      <label>Réalisation<textarea rows={1} maxLength={maxAchievementText} required value={item.text} placeholder="Ex. Première version en ligne" onChange={event => change(index, 'text', event.target.value)}/></label>
      <button type="button" className="studio-figure-remove" aria-label={`Retirer la réalisation ${index + 1}`} onClick={() => update(items.filter((_, i) => i !== index))}>Retirer</button>
      <div className="studio-achievement-marks">{mark(item, index, 'deadline', 'Délai', deadlineMarks)}{mark(item, index, 'incident', 'Après la mise en ligne', incidentMarks)}</div>
    </fieldset>)}
    {items.length < maxAchievements && <button type="button" className="studio-secondary studio-figure-add" onClick={() => update([...items, { date: parisDate(), text: '' }])}><Plus size={16}/> Ajouter une réalisation</button>}
  </div>;
}
