'use client';

import { useId } from 'react';
import { Plus } from 'lucide-react';
import { displayFigure, emptyFigure, figurePeriods, figureSuggestions, figureUnits, maxFigures, parseFigures, type ProjectFigure } from '@/lib/studio-project-data';

export default function ProjectData({ value, onChange }: { value?: string; onChange: (value: string) => void }) {
  const suggestionsId = useId();
  const figures = parseFigures(value) || [];
  const update = (next: ProjectFigure[]) => onChange(next.length ? JSON.stringify(next) : '');
  const change = (index: number, key: keyof ProjectFigure, text: string) =>
    update(figures.map((figure, i) => i === index ? { ...figure, [key]: text } : figure));
  return <section className="studio-figures studio-gains-part" aria-labelledby={`${suggestionsId}-title`}>
    <h3 id={`${suggestionsId}-title`}>Ce que le client a gagné</h3>
    <p>Note ce que le projet a rapporté au client : argent gagné ou économisé, temps gagné, nouveaux clients.</p>
    <datalist id={suggestionsId}>{figureSuggestions.map(label => <option key={label} value={label}/>)}</datalist>
    {figures.map((figure, index) => <fieldset className="studio-figure" key={index}>
      <legend>Chiffre {index + 1}{displayFigure(figure) && <strong>{displayFigure(figure)}</strong>}</legend>
      <div className="studio-form-grid">
        <label className="wide">Ce qui est mesuré<input list={suggestionsId} maxLength={120} value={figure.label} placeholder="Ex. Argent économisé" onChange={event => change(index, 'label', event.target.value)}/></label>
        <div className="studio-figure-value wide">
          <label>Valeur<input inputMode="decimal" maxLength={30} value={figure.value} placeholder="Ex. 1 500" onChange={event => change(index, 'value', event.target.value)}/></label>
          <label>Unité<select value={figure.unit} onChange={event => change(index, 'unit', event.target.value)}>{figureUnits.map(unit => <option key={unit}>{unit}</option>)}</select></label>
          <label>Période<select value={figure.period} onChange={event => change(index, 'period', event.target.value)}>{figurePeriods.map(period => <option key={period}>{period}</option>)}</select></label>
        </div>
        <label className="wide">Source ou calcul<input maxLength={500} value={figure.source} placeholder="Ex. donné par le client en novembre" onChange={event => change(index, 'source', event.target.value)}/></label>
        <label className="studio-check wide"><input type="checkbox" checked={figure.portfolio === 'yes'} onChange={event => change(index, 'portfolio', event.target.checked ? 'yes' : '')}/> Affichable sur le portfolio</label>
      </div>
      <button type="button" className="studio-figure-remove" aria-label={`Retirer le chiffre ${index + 1}`} onClick={() => update(figures.filter((_, i) => i !== index))}>Retirer</button>
    </fieldset>)}
    {figures.length < maxFigures && <button type="button" className="studio-secondary studio-figure-add" onClick={() => update([...figures, emptyFigure()])}><Plus size={16}/> Ajouter un chiffre</button>}
  </section>;
}
