import { invoiceDate, invoiceLanguage, invoiceTermsText } from '@/lib/studio-invoice-i18n';
import { displayCents, invoiceBillingMode, linesForDraft, linesTotal } from '@/lib/studio-invoice-lines';

type Invoice = Record<string, string>;
type Props = { revisions: { original: Invoice; corrected: Invoice }[] };
type Change = { label: string; before: string; after: string; sensitive?: boolean };

const text = (value: string | undefined) => (value || '').replace(/\r\n?/g, '\n').trim();
const number = (value: string) => {
  const normalized = text(value).replace(',', '.');
  return /^\d+(?:\.\d{1,2})?$/.test(normalized) ? String(Number(normalized)) : normalized;
};
const amount = (value: string) => {
  const normalized = number(value);
  return normalized && Number.isFinite(Number(normalized)) ? `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(normalized))} €` : text(value);
};

function changesBetween(original: Invoice, corrected: Invoice): Change[] {
  const changes: Change[] = [];
  const add = (label: string, before: string | undefined, after: string | undefined, normalize: (value: string) => string = text, format: (value: string) => string = text) => {
    if (normalize(before || '') !== normalize(after || '')) changes.push({ label, before: format(before || ''), after: format(after || '') });
  };
  for (const [field, label] of [
    ['client', 'Client'], ['clientAddress', 'Adresse du client'], ['clientSiret', 'SIRET du client'],
    ['clientSiren', 'SIREN du client'], ['clientEmail', 'E-mail du client'],
    ['seller', 'Vendeur'], ['sellerAddress', 'Adresse du vendeur'], ['sellerSiret', 'SIRET du vendeur'], ['siren', 'SIREN du vendeur'],
    ['purchaseOrder', 'Bon de commande'],
  ]) add(label, original[field], corrected[field]);
  for (const [field, label] of [['serviceDate', 'Date de prestation'], ['dueDate', 'Échéance']]) {
    add(label, original[field], corrected[field], text, value => value ? invoiceDate(value, 'fr') : '');
  }
  add('Mode de facturation', original.billingMode, corrected.billingMode, invoiceBillingMode, value => invoiceBillingMode(value) === 'daily' ? 'TJM' : 'Prestations');

  const beforeLines = linesForDraft(original);
  const afterLines = linesForDraft(corrected);
  for (let index = 0; index < Math.max(beforeLines.length, afterLines.length); index++) {
    const before = beforeLines[index];
    const after = afterLines[index];
    const label = `Prestation ${index + 1}`;
    if (!before || !after) {
      const describe = (line: typeof before) => line ? [line.name, line.description, `Quantité : ${number(line.quantity)}`, `Prix unitaire : ${amount(line.unitPrice)}`].filter(Boolean).join('\n') : '';
      changes.push({ label: `${label} ${after ? 'ajoutée' : 'supprimée'}`, before: describe(before), after: describe(after) });
      continue;
    }
    add(`${label} : titre`, before.name, after.name);
    add(`${label} : description`, before.description, after.description);
    add(`${label} : quantité`, before.quantity, after.quantity, number, number);
    add(`${label} : prix unitaire`, before.unitPrice, after.unitPrice, number, amount);
  }
  const beforeTotal = linesTotal(beforeLines);
  const afterTotal = linesTotal(afterLines);
  if (beforeTotal !== afterTotal) changes.push({ label: 'Total', before: displayCents(beforeTotal), after: displayCents(afterTotal) });
  add('Langue', original.language, corrected.language, invoiceLanguage, value => invoiceLanguage(value) === 'en' ? 'English' : 'Français');
  const beforeTerms = invoiceTermsText(original, invoiceLanguage(original.language));
  const afterTerms = invoiceTermsText(corrected, invoiceLanguage(corrected.language));
  for (const [field, label] of [['discountTerms', 'Escompte'], ['latePenalty', 'Pénalités de retard'], ['recoveryTerms', 'Frais de recouvrement']] as const) {
    add(label, beforeTerms[field], afterTerms[field]);
  }
  if (text(original.iban).replace(/\s/g, '').toUpperCase() !== text(corrected.iban).replace(/\s/g, '').toUpperCase()) {
    changes.push({ label: 'IBAN modifié', before: '', after: '', sensitive: true });
  }
  return changes;
}

function versionLabel(data: Invoice, prefix = 'Facture') {
  return `${prefix} ${text(data.invoiceNumber) || 'sans numéro'} du ${invoiceDate(data.issueDate, 'fr')}`;
}

export default function InvoiceRevisionHistory({ revisions }: Props) {
  if (!revisions.length) return null;
  return <details className="studio-send-history studio-revision-history">
    <summary>Historique des modifications ({revisions.length})</summary>
    <ul>{revisions.map(({ original, corrected }, index) => {
      const changes = changesBetween(original, corrected);
      return <li key={`${original.invoiceNumber}-${corrected.invoiceNumber}-${index}`}>
        <details>
          <summary>{versionLabel(corrected)}<span>{versionLabel(original, 'Remplace la facture')}</span></summary>
          {changes.length ? <dl>{changes.map(change => <div key={change.label}>
            <dt>{change.label}</dt>
            {!change.sensitive && <><dd><strong>Avant</strong><span>{change.before || 'Non renseigné'}</span></dd><dd><strong>Après</strong><span>{change.after || 'Non renseigné'}</span></dd></>}
          </div>)}</dl> : <p>Aucune différence dans les champs comparés. Les références des deux versions figurent ci-dessus.</p>}
        </details>
      </li>;
    })}</ul>
  </details>;
}
