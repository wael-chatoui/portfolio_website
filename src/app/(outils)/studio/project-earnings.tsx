'use client';

import { useId, useMemo } from 'react';
import { daysText, euros, parseWorkedDays, projectRollup, type LinkedInvoiceStatus, type RollupInvoice } from '@/lib/studio-project-rollup';

const statusLabels: Record<LinkedInvoiceStatus, string> = {
  draft: 'Brouillon', superseded: 'Remplacée', fictive: 'Hors déclaration', unsent: 'Non envoyée',
  paid: 'Payée', settled: 'Soldée par un avoir', unconfirmed: 'Paiement à confirmer', late: 'En retard', due: 'À encaisser',
};
const shortDate = (value: string) => value.split('-').reverse().join('/');

type Props = {
  projectId?: string;
  invoices: RollupInvoice[];
  workedDays: string;
  onWorkedDays: (value: string) => void;
};

export default function ProjectEarnings({ projectId, invoices, workedDays, onWorkedDays }: Props) {
  const id = useId();
  const rollup = useMemo(() => projectRollup(projectId || '', invoices, workedDays), [projectId, invoices, workedDays]);
  const invalid = !!workedDays.trim() && parseWorkedDays(workedDays) === null;
  return <section className="studio-gains-part studio-earnings" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Ce que le projet m’a rapporté</h3>
    <p>Calculé à partir des factures liées à ce projet. Choisis le projet dans la fiche d’une facture. Ces montants sont écrits dans le fichier du projet à chaque enregistrement du projet.</p>
    <dl className="studio-earnings-grid">
      <div><dt>Facturé</dt><dd>{euros(rollup.billedCents)}<small>{rollup.billedCount} facture{rollup.billedCount > 1 ? 's' : ''}</small></dd></div>
      <div><dt>Encaissé</dt><dd>{euros(rollup.collectedCents)}</dd></div>
      <div><dt>Temps retenu</dt><dd>{daysText(rollup.keptDays)}<small>{rollup.correctedDays !== null ? `corrigé, calculé : ${daysText(rollup.computedDays)}` : 'calculé depuis les factures'}</small></dd></div>
      <div><dt>Moyenne par jour</dt><dd>{rollup.averagePerDayCents === null ? '—' : euros(rollup.averagePerDayCents)}</dd></div>
    </dl>
    {rollup.undeclaredCount > 0 && <p className="studio-earnings-note">{rollup.undeclaredCount} facture{rollup.undeclaredCount > 1 ? 's' : ''} pour {euros(rollup.undeclaredCents)} {rollup.undeclaredCount > 1 ? 'ne sont pas comptées' : 'n’est pas comptée'} : « À déclarer » n’est pas coché.</p>}
    <label className="studio-earnings-days">Temps retenu, en jours (pour corriger)
      <input inputMode="decimal" maxLength={30} value={workedDays} placeholder={`Calculé : ${String(rollup.computedDays).replace('.', ',')}`} aria-invalid={invalid || undefined} aria-describedby={`${id}-help`} onChange={event => onWorkedDays(event.target.value)}/>
    </label>
    <p id={`${id}-help`} className={invalid ? 'studio-error' : undefined} role={invalid ? 'alert' : undefined}>{invalid ? 'Saisis un nombre de jours, par exemple 12 ou 12,5.' : 'Laisse vide pour utiliser le temps calculé depuis les lignes des factures à la journée.'}</p>
    <h4>Factures liées</h4>
    {!projectId ? <p>Enregistre le projet pour pouvoir lui lier des factures.</p> : rollup.invoices.length ? <ul className="studio-earnings-list">
      {rollup.invoices.map(invoice => <li key={invoice.id}>
        <span><strong>{invoice.invoiceNumber || 'Brouillon'}</strong> {invoice.name}{invoice.issueDate && <small> · <time dateTime={invoice.issueDate}>{shortDate(invoice.issueDate)}</time></small>}</span>
        <span>{invoice.amountCents === null ? '' : euros(invoice.amountCents)}</span>
        <span className="studio-tag">{statusLabels[invoice.status]}{!invoice.counted && invoice.status !== 'draft' && ' · non comptée'}</span>
      </li>)}
    </ul> : <p>Aucune facture n’est liée à ce projet pour le moment.</p>}
  </section>;
}
