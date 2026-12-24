'use client';

import { isDue } from '@/lib/studio-agenda';
import { plural } from '@/lib/studio-plural';
import { todoCount, todoList } from '@/lib/studio-todo';
import { filterProjects, overviewProjects, projectFilters, sortProjects, type ProjectFilter } from '@/lib/studio-project-list';
import { matchesSearch } from '@/lib/studio-search';
import { parseRoute, routeHash } from '@/lib/studio-hash';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import Link from 'next/link';
import { copyClientToInvoice } from '@/lib/studio-billing';
import { revenueTotals } from '@/lib/studio-revenue';
import { invoicePaymentMethod, invoicePaymentMethods, purchaseRegister, registerYears, revenueRegister } from '@/lib/studio-registers';
import { contactInvoices, expensePeriodTotal, newExpenseProblem, paymentModes, sortExpenses } from '@/lib/studio-expense';
import InvoiceEditor from './invoice-editor';
import InvoicePreview from './invoice-preview';
import InvoiceSettingsForm from './invoice-settings';
import { invoiceSettings } from '@/lib/studio-invoice-settings';
import ContactInvoices from './contact-invoices';
import InvoiceRevisionHistory from './invoice-revision-history';
import InvoiceSendHistory from './invoice-send-history';
import InvoiceReminder from './invoice-reminder';
import BillingProfileForm from './billing-profile';
import UrssafEstimate from './urssaf-estimate';
import GainEditor from './gain-editor';
import ProjectPitch from './project-pitch';
import ProjectValuePanel, { standingLabels } from './project-value';
import ValueOverview, { ValueAlerts } from './value-overview';
import ProjectEarnings from './project-earnings';
import ProjectAchievements from './project-achievements';
import AnalyticsPreference from './analytics-preference';
import { cleanAchievements, cleanRates, parseAchievements } from '@/lib/studio-project-data';
import { extraType, gainProblem, gainTotals, normalizeGain } from '@/lib/studio-gains';
import { euroText, hoursText, projectValue, settingNumber, trackedCategory, valueSettings } from '@/lib/studio-value';
import { parseWorkedDays } from '@/lib/studio-project-rollup';
import { missingNumbersLabel, missingNumbersSummary } from '@/lib/studio-numbering';
import { analyticsDashboardUrl } from '@/lib/analytics-policy';
import { invoiceLanguage } from '@/lib/studio-invoice-i18n';
import { deletableInvoiceId, dueDateAfter, invoiceIssueProblem, invoicePdfFilename, invoiceRectificationProblem, invoiceSendUpdate, modifiedAfterSendProblem, parisDate, type InvoiceFieldError } from '@/lib/studio-invoice-policy';
import { collectionState, collectionSummary, daysLate, declarableRevenue, potentialRevenue, revenuePeriods, type CollectionState, type RevenuePeriod } from '@/lib/studio-collection';
import { lastReminder, withReminder } from '@/lib/studio-reminder';
import { addFailure, alreadySaved, createSaveQueue, mergeLoaded, sameChange, saveRequest, withPending, type EditMode, type RecordItem, type RecordKind as Kind, type SaveFailure, type SaveJob } from '@/lib/studio-save-queue';
import { editableInvoice, newImportedInvoice, newInvoice, newRectifyingInvoice, paymentStatus, type BillingProfile } from '@/lib/studio-profile';
import { displayCents, formatCents, linesForDraft, linesTotal, normalizeAmount, parseLines, type InvoiceLine } from '@/lib/studio-invoice-lines';
import { AlarmClock, ArrowDownLeft, ArrowUpRight, Hourglass, BriefcaseBusiness, FolderKanban, LayoutDashboard, LogOut, Plus, ShieldCheck, ReceiptText, Search, TrendingUp, Users, Wallet, X } from 'lucide-react';

type PdfInDrive = { name: string; folder: string; invoiceId?: string | null };
const noJobs: SaveJob[] = [];
type FormError = InvoiceFieldError;

function invoiceRevisionPairs(id: string, records: RecordItem[], replacements: Map<string, RecordItem>) {
  const pairs: { original: RecordItem['data']; corrected: RecordItem['data'] }[] = [];
  const visited = new Set([id]);
  let latest = id;
  for (let next = replacements.get(latest); next && !visited.has(next.id); next = replacements.get(latest)) {
    latest = next.id;
    visited.add(latest);
  }
  visited.clear();
  let corrected = records.find(item => item.id === latest);
  while (corrected?.data.replacesInvoiceId && !visited.has(corrected.id)) {
    const originalId = corrected.data.replacesInvoiceId;
    const original = records.find(item => item.id === originalId);
    if (!original) break;
    pairs.push({ original: original.data, corrected: corrected.data });
    visited.add(corrected.id);
    corrected = original;
  }
  return pairs;
}

/** The invoice number, with the client when two invoices carry the same number. */
function invoiceLabel(item: RecordItem, records: RecordItem[]) {
  const number = item.data.invoiceNumber || item.data.name;
  const shared = records.some(record => record.id !== item.id && record.kind === 'invoice' && record.data.invoiceNumber === number);
  return shared && item.data.client ? `${number} (${item.data.client})` : number;
}

/** `newId`: the id of a creation being corrected after a refusal. `restored`: the form already holds what a refused save had typed. `back`: the project to show again once a gain opened from it is closed. */
type EditorInput = { kind: Kind; id?: string; data: Record<string, string>; newId?: string; restored?: boolean; back?: string };
type Editor = EditorInput & { initialData: Record<string, string>; customDueDate?: string };
type ProjectTab = 'sheet' | 'value' | 'pitch' | 'achievements' | 'notes';
const projectTabs: { key: ProjectTab; label: string }[] = [{ key: 'sheet', label: 'Fiche' }, { key: 'value', label: 'Valeur' }, { key: 'pitch', label: 'Argumentaire' }, { key: 'achievements', label: 'Réalisations' }, { key: 'notes', label: 'Notes' }];
type Section = 'overview' | 'backup' | Kind;
type Field = { key: string; label: string; type?: string; options?: string[]; placeholder?: string };
const sections: { key: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard }, { key: 'project', label: 'Projets', icon: FolderKanban }, { key: 'gain', label: 'Gains', icon: TrendingUp }, { key: 'contact', label: 'Contacts', icon: Users }, { key: 'invoice', label: 'Facturation', icon: ReceiptText }, { key: 'expense', label: 'Dépenses', icon: Wallet }, { key: 'backup', label: 'Réglages', icon: ShieldCheck },
];
const forms: Record<Kind, { singular: string; intro: string; fields: Field[] }> = {
  project: { singular: 'projet', intro: 'Rassemble tes activités, leur place dans ton travail et leur prochaine étape.', fields: [
    { key: 'name', label: 'Nom du projet' }, { key: 'category', label: 'Type', options: ['Produit personnel', trackedCategory, 'Outil interne', 'Réalisation', 'Autre'] }, { key: 'status', label: 'Situation', options: ['À préciser', 'En cours', 'En pause', 'Terminé'] }, { key: 'priority', label: 'Priorité', options: ['À définir', 'Haute', 'Normale', 'Basse'] }, { key: 'next', label: 'Prochaine action' }, { key: 'nextDate', label: 'Pour le', type: 'date' }, { key: 'url', label: 'Lien', type: 'url', placeholder: 'https://…' },
  ] },
  contact: { singular: 'contact', intro: 'Suis tes échanges et garde une prochaine action pour chaque relation.', fields: [
    { key: 'name', label: 'Nom' }, { key: 'company', label: 'Organisation' }, { key: 'email', label: 'Email', type: 'email' }, { key: 'phone', label: 'Téléphone', type: 'tel' }, { key: 'status', label: 'Relation', options: ['À qualifier', 'Prospect', 'Échange en cours', 'Client', 'Partenaire', 'Sans suite'] }, { key: 'next', label: 'Prochaine action' }, { key: 'nextDate', label: 'Pour le', type: 'date' }, { key: 'notes', label: 'Notes', type: 'textarea' },
    { key: 'legalName', label: 'Raison sociale' }, { key: 'billingEmail', label: 'E-mail de facturation', type: 'email' }, { key: 'siren', label: 'SIREN' }, { key: 'siret', label: 'SIRET' }, { key: 'vatNumber', label: 'Numéro de TVA intracommunautaire' }, { key: 'registeredAddress', label: 'Adresse du siège', type: 'textarea' }, { key: 'billingAddress', label: 'Adresse de facturation', type: 'textarea' }, { key: 'driveFolder', label: 'Dossier Google Drive du client (sous Factures)' }, { key: 'billingWarning', label: 'Point à vérifier pour la facturation', type: 'textarea' },
  ] },
  invoice: { singular: 'facture', intro: 'Crée tes factures et suis leur paiement et leur déclaration.', fields: [] },
  gain: { singular: 'gain', intro: 'Note ce que ton travail a rapporté à tes clients, preuve à l’appui, et ce que tu as fait hors mission.', fields: [] },
  expense: { singular: 'dépense', intro: 'Note les dépenses professionnelles pour garder une vue de trésorerie.', fields: [
    { key: 'name', label: 'Libellé' }, { key: 'category', label: 'Catégorie', options: ['Logiciel', 'Hébergement', 'Matériel', 'Déplacement', 'Prestataire', 'Autre'] }, { key: 'amount', label: 'Montant en euros', type: 'text', placeholder: 'Ex. 29,90' }, { key: 'date', label: 'Date', type: 'date' }, { key: 'status', label: 'Suivi', options: ['À payer', 'Payé'] }, { key: 'paymentMode', label: 'Mode de paiement', options: paymentModes }, { key: 'receipt', label: 'Justificatif', placeholder: 'Référence ou nom du fichier' }, { key: 'notes', label: 'Notes', type: 'textarea' },
  ] },
};
/** What the preview prints: the values trimmed as the server stores them, with the number the invoice should get. */
function previewData(data: Record<string, string>, suggested: string | null): Record<string, string> {
  const trimmed = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, (value || '').trim()]));
  const own = data.replacesInvoiceId && !data.issuedAt ? '' : trimmed.invoiceNumber;
  return { ...trimmed, invoiceNumber: own || suggested || '' };
}
const money = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n / 100);
const cents = (v?: string) => { const [whole, fraction = ''] = (v || '0').replace(',', '.').split('.'); return Number(whole || 0) * 100 + Number((fraction + '00').slice(0, 2)); };
const sum = (items: RecordItem[]) => items.reduce((total, item) => total + cents(item.data.amount), 0);
const newGain = (projectId = ''): Record<string, string> => ({ projectId, type: 'Argent économisé', proof: 'mesuré', state: 'en service', unit: '€', period: 'par mois' });
const newExtra = (projectId: string): Record<string, string> => ({ projectId, type: extraType, startedAt: parisDate() });
type InvoiceFilter = 'all' | 'unsent' | 'due' | 'late' | 'paid' | 'fictive';
const invoiceFilters: { key: InvoiceFilter; label: string; states?: CollectionState[] }[] = [
  { key: 'all', label: 'Toutes' }, { key: 'unsent', label: 'Non envoyées', states: ['unsent'] }, { key: 'due', label: 'À encaisser', states: ['due', 'late'] }, { key: 'late', label: 'En retard', states: ['late'] },
  { key: 'paid', label: 'Payées', states: ['paid'] }, { key: 'fictive', label: 'Hors déclaration', states: ['fictive'] },
];
async function buildInvoicePdf(data: Record<string, string>): Promise<Blob> {
  if (data.vat && Number(data.vat.replace(',', '.')) !== 0) throw new Error('Cette facture ancienne contient de la TVA et ne peut pas être exportée avec ce modèle.');
  if (linesTotal(linesForDraft(data)) === null) throw new Error('Vérifie les prestations enregistrées avant d’exporter le PDF.');
  return renderInvoicePdf(data);
}
/** The one way a PDF is made: the archived invoice and the preview of the editor come from the same function. */
async function renderInvoicePdf(data: Record<string, string>, options?: { preview: boolean }): Promise<Blob> {
  if (data.vat && Number(data.vat.replace(',', '.')) !== 0) throw new Error('Cette facture ancienne contient de la TVA et ne peut pas être exportée avec ce modèle.');
  const [{ createInvoicePdf }, font] = await Promise.all([
    import('@/lib/studio-invoice-pdf'),
    fetch('/fonts/noto-sans-regular.ttf').then(response => { if (!response.ok) throw new Error('Police indisponible'); return response.arrayBuffer(); }),
  ]);
  return new Blob([createInvoicePdf(data, new Uint8Array(font), options)], { type: 'application/pdf' });
}
function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const loginMessages: Record<string, string> = {
  refuse: 'Ce compte Google n’est pas autorisé à ouvrir le studio.',
  jeton: 'Google n’a pas donné l’accès à ton Drive. Réessaie en acceptant toutes les autorisations.',
  drive: 'Compte reconnu, mais Google Drive ne répond pas. Vérifie que l’API Google Drive est activée dans le projet Google, attends quelques minutes, puis réessaie.',
  echec: 'La connexion a échoué. Réessaie.',
  config: 'La connexion n’est pas encore configurée.',
};
const failureTitles: Record<SaveJob['action'], string> = {
  payment: 'paiement non enregistré', declaration: 'déclaration non enregistrée', edit: 'modifications non enregistrées', create: 'création non enregistrée',
  send: 'envoi non enregistré', reminder: 'relance non enregistrée', delete: 'suppression non effectuée', pdf: 'PDF non envoyé vers Google Drive',
};
/** What was typed in a form is lost when its failure is closed. */
const holdsTyping = (job: SaveJob) => job.action === 'edit' || job.action === 'create';
/** Invoices shown before « Voir plus », and added by each click. */
const invoicePage = 20;
const shortDate = (value: string) => value.split('-').reverse().join('/');

export default function Studio({ initiallyAuthenticated, devLogin, loginError }: { initiallyAuthenticated: boolean; devLogin: boolean; loginError?: string }) {
  const [auth, setAuth] = useState(initiallyAuthenticated);
  const [invoiceLimit, setInvoiceLimit] = useState(invoicePage);
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilter>('all');
  const [registerYear, setRegisterYear] = useState(Number(parisDate().slice(0, 4)));
  const [revenuePeriod, setRevenuePeriod] = useState<RevenuePeriod>('quarter');
  const [expensePeriod, setExpensePeriod] = useState<RevenuePeriod>('month');
  const [profile, setProfile] = useState<BillingProfile | null>(null); const [profileBase, setProfileBase] = useState('');
  const [missing, setMissing] = useState<string[]>([]); const [nextNumber, setNextNumber] = useState<string | null>(null);
  const [drivePdfs, setDrivePdfs] = useState<PdfInDrive[]>([]); const [drivePdfsError, setDrivePdfsError] = useState('');
  // `stored` is what Google Drive holds; `records` adds the changes still being saved.
  const [stored, setStored] = useState<RecordItem[]>([]); const storedRef = useRef<RecordItem[]>([]);
  const [queue] = useState(() => createSaveQueue());
  const pendingJobs = useSyncExternalStore(queue.subscribe, queue.pending, () => noJobs);
  const records = useMemo(() => withPending(stored, pendingJobs), [stored, pendingJobs]);
  const replacements = useMemo(() => new Map(records.filter(item => item.kind === 'invoice' && item.data.issuedAt && item.data.replacesInvoiceId)
    .map(item => [item.data.replacesInvoiceId, item])), [records]);
  const [failures, setFailures] = useState<SaveFailure[]>([]);
  const refreshing = useRef<Promise<unknown> | null>(null);
  /** When each record was last written: an older reading of the list must not undo it. */
  const touched = useRef(new Map<string, number>()); const clock = useRef(0); const loadedAt = useRef(0);
  /** Records whose change was refused because the session ended: named on the sign-in screen. */
  const [lost, setLost] = useState<string[]>([]);
  const [section, setSection] = useState<Section>('overview');
  const [loading, setLoading] = useState(initiallyAuthenticated); const [opening, setOpening] = useState(false); const [backupBusy, setBackupBusy] = useState(false); const [error, setError] = useState('');
  const [backupNotice, setBackupNotice] = useState('');
  const [query, setQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('active');
  const [editing, setEditing] = useState<Editor | null>(null);
  // Read by the back button handler: a route change must not happen behind an open editor.
  const editingRef = useRef<Editor | null>(null);
  useEffect(() => { editingRef.current = editing; }, [editing]);
  const [projectTab, setProjectTab] = useState<ProjectTab>('sheet');
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmUnpaid, setConfirmUnpaid] = useState(false);
  const [formError, setFormError] = useState<FormError | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [paying, setPaying] = useState<{ id: string; date: string; method: string } | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const previewButton = useRef<HTMLButtonElement>(null);
  const showRoute = useCallback((next: Section, filter: InvoiceFilter) => {
    setCreatedId(null); setSection(next); setQuery(''); setInvoiceLimit(invoicePage); setInvoiceFilter(filter); setError(''); setBackupNotice('');
  }, [setCreatedId, setSection, setQuery, setInvoiceLimit, setInvoiceFilter, setError, setBackupNotice]);
  useEffect(() => {
    const follow = () => { if (editingRef.current) return; const route = parseRoute(window.location.hash); showRoute(route.section as Section, route.filter as InvoiceFilter); };
    window.addEventListener('popstate', follow);
    void Promise.resolve().then(follow);
    return () => window.removeEventListener('popstate', follow);
  }, [showRoute]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const closeTrigger = useRef<HTMLElement | null>(null);
  // The PDF generated for the last issued or edited invoice: the same file is downloaded and sent to Google Drive.
  const pdfBlob = useRef<{ id: string; blob: Blob } | null>(null);
  const dialogOpen = !!editing;
  // A created invoice stays editable until it is marked as sent.
  const editableInvoiceOpen = editing?.kind === 'invoice' && !!editing.data.issuedAt && editing.initialData.unsent === 'yes';
  const startingCorrection = editing?.kind === 'invoice' && !editing.data.issuedAt && !!editing.data.replacesInvoiceId;
  const dirty = !!editing && Object.keys(editing.data).some(key =>
    (editing.data[key] || '') !== (editing.initialData[key] || ''));

  const closePreview = () => {
    setPreviewing(false);
    requestAnimationFrame(() => previewButton.current?.focus());
  };

  const discardEditor = () => {
    setPreviewing(false);
    setConfirmClose(false);
    setConfirmUnpaid(false);
    setFormError(null);
    if (!backToProject()) setEditing(null);
  };

  const keepEditing = () => {
    setConfirmClose(false);
    requestAnimationFrame(() => closeTrigger.current?.focus());
  };

  const closeEditor = () => {
    if (confirmClose) {
      keepEditing();
    } else if (dirty) {
      closeTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setConfirmClose(true);
    } else {
      discardEditor();
    }
  };

  /** Closes a gain opened from its project by showing the project again, on the list of its gains. */
  function backToProject(): boolean {
    const project = editing?.back ? records.find(item => item.id === editing.back && !item.problem) : undefined;
    if (project) openRecord(project, 'value');
    return !!project;
  }

  function openEditor(editor: EditorInput, typed: Record<string, string> = {}, tab: ProjectTab = 'sheet') {
    if (!editing) trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPreviewing(false);
    setConfirmClose(false);
    setConfirmUnpaid(false);
    setFormError(null);
    setProjectTab(tab);
    setEditing({ ...editor, data: { ...editor.data, ...typed }, initialData: editor.data });
    if (editing) requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      dialog.scrollTop = 0;
      const start = dialog.querySelector<HTMLElement>('[data-invoice-start]') || dialog.querySelector<HTMLElement>('.studio-modal-close');
      start?.focus({ preventScroll: true });
    });
  }

  /** Opens a record. After a refused save, the form holds what was typed, on top of the version now in Google Drive. */
  function openRecord(item: RecordItem, tab?: ProjectTab, back?: string) {
    const failure = failures.find(entry => entry.job.id === item.id && entry.job.action === 'edit');
    const data = item.kind === 'invoice' ? editableInvoice(item.data, profile) : item.data;
    const locked = failure?.job.value === 'content' && data.unsent !== 'yes';
    openEditor({ kind: item.kind, id: item.id, data, restored: !!failure, back }, failure && !locked ? failure.job.fields : {}, tab);
    if (failure) setFormError({ field: failure.field || '', message: failure.reason });
  }
  function reopenFailure({ job, reason, field }: SaveFailure) {
    const item = records.find(record => record.id === job.id);
    if (item) { openRecord(item); return; }
    openEditor({ kind: job.kind, data: job.fields, newId: job.action === 'create' ? job.id : undefined });
    setFormError({ field: ['replacesInvoiceId', 'confirmUnpaid'].includes(field || '') ? '' : field || '', message: reason });
  }

  useEffect(() => {
    if (confirmClose) dialogRef.current?.querySelector<HTMLElement>('.studio-keep-editing')?.focus();
  }, [confirmClose]);

  useEffect(() => {
    if (!dialogOpen) return;
    const dialog = dialogRef.current;
    const previous = trigger.current;
    // A mobile keyboard should open only when the user selects a text field.
    const start = dialog?.querySelector<HTMLElement>('[data-invoice-start]') || dialog?.querySelector<HTMLElement>('.studio-modal-close');
    start?.focus({ preventScroll: true });
    return () => { previous?.focus(); };
  }, [dialogOpen]);

  useEffect(() => {
    if (!dialogOpen) return;
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        // Escape leaves the preview before it leaves the form.
        if (previewing && !confirmClose) closePreview();
        else closeEditor();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const elements = [...dialogRef.current.querySelectorAll<HTMLElement>(
        'button:enabled, input:enabled, select:enabled, textarea:enabled, summary, a[href]',
      )].filter(element => element.getClientRects().length && (!(element instanceof HTMLInputElement) ||
        element.type !== 'radio' || element.checked));
      const first = elements[0];
      const last = elements.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  });

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (!formError || confirmClose) return;
    const dialog = dialogRef.current;
    const control = formError.field && dialog?.querySelector<HTMLElement>(
      `[data-invoice-field="${CSS.escape(formError.field)}"],[data-field="${CSS.escape(formError.field)}"]`,
    );
    const target = control || dialog?.querySelector<HTMLElement>('.studio-form-error');
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    }
  }, [formError, confirmClose]);

  const setRecords = useCallback((update: (current: RecordItem[]) => RecordItem[]) => {
    storedRef.current = update(storedRef.current);
    setStored(storedRef.current);
  }, []);

  const load = useCallback(async (): Promise<RecordItem[] | null> => {
    const startedAt = ++clock.current;
    try {
      const [response, profileResponse] = await Promise.all([fetch('/api/studio/records', { cache: 'no-store' }), fetch('/api/studio/profile', { cache: 'no-store' })]);
      const data = await response.json(); const profileData = await profileResponse.json();
      if (!response.ok || !profileResponse.ok) { if (response.status === 401 || profileResponse.status === 401) setAuth(false); throw new Error(data.error || profileData.error); }
      // A newer reading is already on screen.
      if (startedAt < loadedAt.current) return storedRef.current;
      loadedAt.current = startedAt;
      const list = mergeLoaded(data.records, storedRef.current, touched.current, startedAt);
      // The token of the profile file is not part of the profile itself.
      const { base: embeddedBase, ...profileFields } = (profileData.profile || {}) as BillingProfile;
      setRecords(() => list); setMissing(Array.isArray(data.missingInvoices) ? data.missingInvoices : []);
      setNextNumber(typeof data.nextInvoiceNumber === 'string' ? data.nextInvoiceNumber : null);
      setProfile(profileData.profile ? profileFields : null); setProfileBase(typeof profileData.base === 'string' ? profileData.base : embeddedBase || '');
      setError(''); return list;
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Chargement impossible.'); return null; } finally { setLoading(false); }
  }, [setRecords]);
  useEffect(() => { if (auth) void Promise.resolve().then(load); }, [auth, load]);
  const loadPdfs = useCallback(async () => {
    try {
      const response = await fetch('/api/studio/pdfs', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setDrivePdfs(Array.isArray(result.pdfs) ? result.pdfs : []); setDrivePdfsError('');
    } catch { setDrivePdfsError('La liste des PDF de Google Drive n’a pas pu être chargée.'); }
  }, []);
  useEffect(() => { if (auth && section === 'invoice' && !loading) void Promise.resolve().then(loadPdfs); }, [auth, section, loading, loadPdfs]);
  async function openLocal() {
    setOpening(true); setError(''); setLost([]);
    try { const response = await fetch('/api/studio/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || 'Connexion impossible.'); setLoading(true); setAuth(true); }
    catch (e) { setError(e instanceof Error ? e.message : 'Connexion impossible.'); } finally { setOpening(false); }
  }
  // Closing the tab now would lose the changes that were not sent yet.
  const unsaved = pendingJobs.length > 0 || failures.some(({ job }) => holdsTyping(job));
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);
  async function logout() { if (unsaved && !window.confirm('Des modifications ne sont pas encore enregistrées. Te déconnecter maintenant ?')) return; queue.cancelWaiting(); setFailures([]); await fetch('/api/studio/session', { method: 'DELETE' }); setAuth(false); setRecords(() => []); setProfile(null); setEditing(null); setCreatedId(null); pdfBlob.current = null; setFormError(null); }
  /** Sends the PDF of an invoice to Google Drive. A failure never hides the invoice: it leaves a retry button. */
  async function sendPdf(id: string, label: string) {
    const record = storedRef.current.find(item => item.id === id);
    if (!record || record.data.historical === 'yes') return;
    try {
      const blob = await buildInvoicePdf(record.data);
      pdfBlob.current = { id, blob };
      const response = await fetch(`/api/studio/invoice-pdf?id=${encodeURIComponent(id)}`, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: blob, signal: AbortSignal.timeout(60_000) });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) { endSession([label]); return; }
      if (!response.ok || !result.record) throw new Error(result.error || 'Google Drive n’a pas répondu.');
      replaceRecord(result.record);
      void loadPdfs();
    } catch (e) {
      const reason = e instanceof Error && e.name === 'Error' ? e.message : 'La connexion a été coupée.';
      setFailures(current => addFailure(current, { job: { id, kind: 'invoice', action: 'pdf', label, value: '', fields: {}, changes: {} }, reason }));
      // The PDF may be linked even though its answer was lost: the next write needs the current token.
      await refresh();
    }
  }
  function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || confirmClose || previewing) return;
    const isInvoice = editing.kind === 'invoice';
    const issuing = isInvoice && !editing.data.issuedAt;
    const editingUnsent = isInvoice && !issuing && editing.initialData.unsent === 'yes';
    const historical = editing.data.historical === 'yes';
    setFormError(null);

    if (startingCorrection && !confirmUnpaid) {
      setFormError({ field: '', message: 'Confirme que tu n’as reçu aucun règlement pour la facture d’origine.' });
      return;
    }

    if (editing.kind === 'expense' && !editing.id) {
      const problem = newExpenseProblem(editing.data);
      if (problem) { setFormError({ field: '', message: problem.message }); return; }
    }
    let typedAmount = '';
    if (editing.kind === 'expense' && editing.data.amount?.trim()) {
      const amount = normalizeAmount(editing.data.amount);
      if (!/^\d{1,9}(?:[.,]\d{1,2})?$/.test(amount)) {
        setFormError({ field: '', message: 'Écris le montant en euros, par exemple 29,90 ou 1 500.' });
        return;
      }
      typedAmount = amount;
    }

    if (editing.kind === 'project') {
      // Only the open tab is in the page, so the browser cannot check the other one.
      if (!editing.data.name?.trim()) {
        setProjectTab('sheet');
        setFormError({ field: '', message: 'Renseigne le nom du projet.' });
        return;
      }
      if (cleanRates(editing.data.rates) === null) {
        setProjectTab('value');
        setFormError({ field: '', message: 'Complète chaque tarif : une date et un montant, par exemple 250 ou 312,50.' });
        return;
      }
      if ((['daysPerWeek', 'weeksPerYear', 'marketRate'] as const).some(key => editing.data[key]?.trim() && settingNumber(key, editing.data[key]) === null)) {
        setProjectTab('value');
        setFormError({ field: '', message: 'Vérifie les jours par semaine (7 au plus), les semaines par an (53 au plus) et le prix du marché.' });
        return;
      }
      if (editing.data.workedDays?.trim() && parseWorkedDays(editing.data.workedDays) === null) {
        setProjectTab('value');
        setFormError({ field: '', message: 'Le temps retenu doit être un nombre de jours, par exemple 12 ou 12,5.' });
        return;
      }
      if (cleanAchievements(editing.data.achievements) === null) {
        setProjectTab('achievements');
        setFormError({ field: '', message: 'Complète chaque réalisation de l’onglet Réalisations : une date et un texte.' });
        return;
      }
    }

    if (editing.kind === 'gain') {
      const problem = gainProblem(normalizeGain(editing.data));
      if (problem) { setFormError(problem); return; }
    }

    if (issuing || editingUnsent) {
      if (historical && !editing.data.sourcePdf) {
        setFormError({ field: 'sourcePdf', message: 'Choisis un PDF valide à importer.' });
        return;
      }
      if (!historical) {
        const problem = invoiceIssueProblem(editing.data);
        if (problem) {
          setFormError(problem);
          return;
        }
      }
      if (editing.data.items) {
        const lines = parseLines(editing.data.items);
        if (!lines || linesTotal(lines) === null) {
          setFormError({ field: 'lines', message: 'Renseigne le nom, une quantité positive et un prix valide pour chaque ligne.' });
          return;
        }
      }
    }

    const { initialData, kind } = editing;
    const data = kind === 'gain' ? normalizeGain(editing.data) : typedAmount ? { ...editing.data, amount: typedAmount } : editing.data;
    const name = kind === 'invoice' ? data.invoiceNumber || `Facture ${data.client || data.name || ''}`.trim() : data.name.trim();
    if (!backToProject()) setEditing(null);
    if (!editing.id) {
      const shown = { ...data };
      delete shown.sourcePdf;
      queueJob({ id: editing.newId || crypto.randomUUID(), kind, action: 'create', label: name, value: '', fields: data, changes: shown,
        ...(isInvoice ? { lane: 'numbers' } : {}), ...(startingCorrection ? { confirmUnpaid } : {}) });
      if (isInvoice) { setQuery(''); setInvoiceLimit(invoicePage); }
      return;
    }
    const { id } = editing;
    const mode: EditMode = !isInvoice ? 'record' : issuing ? 'issue' : editingUnsent ? 'content' : 'tracking';
    const keys = mode === 'tracking' ? ['status', 'paidAt', 'paymentMethod', 'paymentUnconfirmed', 'declared', 'language', 'projectId'] : Object.keys({ ...initialData, ...data });
    // Only what was changed is sent: the rest keeps the value now in Google Drive. A draft to issue is sent whole, with its proposed values.
    const changed = Object.fromEntries(keys.filter(key => mode === 'issue' || (data[key] || '') !== (initialData[key] || '')).map(key => [key, data[key] || '']));
    // A save refused while this form was open is not lost: it goes along with this one.
    const refused = editing.restored ? undefined : failures.find(failure => failure.job.id === id && failure.job.action === 'edit' && failure.job.value === mode);
    const fields = { ...refused?.job.fields, ...changed };
    if (!Object.keys(fields).length) return;
    const shown = { ...fields };
    delete shown.sourcePdf;
    if (mode === 'content') {
      pdfBlob.current = null;
      if (data.status === 'Payé') shown.unsent = '';
    }
    const item = records.find(record => record.id === id);
    queueJob({ id, kind, action: 'edit', label: isInvoice && item ? invoiceLabel(item, records) : name, value: mode, fields, changes: shown,
      ...(mode === 'issue' ? { lane: 'numbers' } : {}), ...(startingCorrection ? { confirmUnpaid } : {}) });
  }

  /** Shows the change at once and saves it in the background, so that several invoices can be handled in a row. */
  function updateInvoiceTracking(item: RecordItem, update: 'payment' | 'declaration', value: string, paidOn?: string, method?: string) {
    if (!item.data.issuedAt) return;
    if (update === 'payment' && item.data.unsent === 'yes'
      && !window.confirm(`Marquer ${item.data.invoiceNumber || item.data.name} comme envoyée ? Elle ne pourra plus être modifiée.`)) return;
    const changes: Record<string, string> = update === 'payment'
      ? { status: value, paymentUnconfirmed: '', paidAt: value === 'Payé' ? paidOn || item.data.paidAt || parisDate() : '', unsent: '', sentAt: item.data.unsent === 'yes' ? parisDate() : item.data.sentAt || '' }
      : { declared: value };
    queueJob({ id: item.id, kind: 'invoice', action: update, value, fields: paidOn ? { paidAt: paidOn, ...(method ? { paymentMethod: method } : {}) } : {}, changes: method ? { ...changes, paymentMethod: method } : changes, label: invoiceLabel(item, records) });
  }
  /** « Payé » chosen in the list: the payment day is asked first, since it decides the URSSAF period. */
  function confirmPayment(item: RecordItem) {
    if (!paying || paying.id !== item.id || !paying.date) return;
    setPaying(null);
    updateInvoiceTracking(item, 'payment', 'Payé', paying.date, paying.method);
  }

  function dismissFailure(job: SaveJob) {
    setFailures(current => current.filter(failure => !sameChange(failure.job, job)));
  }
  function closeFailure(job: SaveJob) {
    if (!holdsTyping(job) || window.confirm(`Abandonner ce que tu as saisi pour ${job.label} ?`)) dismissFailure(job);
  }
  function queueJob(job: SaveJob) {
    dismissFailure(job);
    queue.add(job, runJob);
  }

  function replaceRecord(record: RecordItem) {
    touched.current.set(record.id, ++clock.current);
    setRecords(current => current.some(item => item.id === record.id) ? current.map(item => item.id === record.id ? record : item) : [record, ...current]);
  }
  /** Reads the list again after a failure: the next change needs the current token of its file. One reading serves every change that failed meanwhile. */
  function refresh() {
    refreshing.current ||= load().finally(() => { refreshing.current = null; });
    return refreshing.current;
  }
  /** Several changes are refused at the same moment: the sign-in screen names them all. */
  function endSession(labels: string[]) {
    const waiting = queue.cancelWaiting().map(entry => entry.label);
    setLost(current => [...new Set([...current, ...labels, ...waiting])]);
    setFailures([]);
    setError('Session expirée. Reconnecte-toi.');
    setAuth(false);
  }

  async function runJob(job: SaveJob) {
    await refreshing.current;
    if (job.action === 'pdf') { await sendPdf(job.id, job.label); return; }
    const request = saveRequest(job, storedRef.current.find(record => record.id === job.id));
    let reason = 'Cette fiche n’est plus dans Google Drive.';
    let field: string | undefined;
    if (request) {
      try {
        const response = await fetch('/api/studio/records', { method: request.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request.body), signal: AbortSignal.timeout(60_000) });
        const result = await response.json().catch(() => ({}));
        if (response.ok && (result.record || job.action === 'delete')) { await finishJob(job, result.record); return; }
        if (response.status === 401) { endSession([job.label]); return; }
        // The list is read again just below, so there is nothing left to reload by hand.
        reason = String(result.error || 'Google Drive n’a pas répondu.').replace(/ Recharge\.$/, ' La liste vient d’être relue.');
        field = typeof result.field === 'string' ? result.field : undefined;
      } catch { reason = 'La connexion a été coupée.'; }
    }
    const list = await refresh();
    const record = storedRef.current.find(item => item.id === job.id);
    // The write may have gone through even though its answer was lost.
    if (list && alreadySaved(record, job)) { await finishJob(job, record); return; }
    setFailures(current => addFailure(current, { job, reason, field }));
    // An open form must not go on showing a sending that was refused.
    if (job.action === 'send' && record) setEditing(current => current?.id === job.id && current.data === current.initialData ? { ...current, data: record.data, initialData: record.data } : current);
  }
  async function finishJob(job: SaveJob, record?: RecordItem) {
    if (job.action === 'delete') {
      touched.current.set(job.id, ++clock.current);
      setRecords(current => current.filter(item => item.id !== job.id));
    } else if (record) replaceRecord(record);
    if (job.kind !== 'invoice') return;
    const issued = job.action === 'create' || (job.action === 'edit' && job.value === 'issue');
    if (issued) setCreatedId(job.id);
    if (issued || (job.action === 'edit' && job.value === 'content')) await sendPdf(job.id, record?.data.invoiceNumber || job.label);
    // The missing numbers and the next one changed: read again without holding anything back.
    if (issued || job.action === 'delete') { void load(); void loadPdfs(); }
  }

  /** Notes today's reminder of a late invoice. The save goes on in the background. */
  function noteReminder(item: RecordItem, day: string) {
    const reminderHistory = withReminder(item.data, day);
    queueJob({ id: item.id, kind: 'invoice', action: 'reminder', value: day, fields: {}, changes: { reminderHistory }, label: invoiceLabel(item, records) });
    setEditing(current => current?.id === item.id ? { ...current, data: { ...current.data, reminderHistory }, initialData: { ...current.initialData, reminderHistory } } : current);
  }

  /** Notes a sending. Returns false, with a message in the form, when the date cannot be accepted. */
  function recordInvoiceSend(sentOn: string) {
    const item = records.find(record => record.id === editing?.id);
    if (!item || dirty) return false;
    const { data, error: problem } = invoiceSendUpdate(item.data, sentOn, parisDate(), replacements.get(item.id)?.data.issueDate);
    if (!data) { setFormError({ field: '', message: problem || 'Date d’envoi invalide.' }); return false; }
    setFormError(null);
    queueJob({ id: item.id, kind: 'invoice', action: 'send', value: sentOn, fields: {}, changes: { unsent: data.unsent, sentAt: data.sentAt, sendHistory: data.sendHistory }, label: invoiceLabel(item, records) });
    setEditing(current => current?.id === item.id ? { ...current, data, initialData: data } : current);
    return true;
  }

  async function exportInvoice(id: string, data: Record<string, string>, inForm = false) {
    if (pdfBusy) return;
    const setExportError = (message: string) => {
      if (inForm) setFormError(message ? { field: '', message } : null);
      else setError(message);
    };
    setExportError('');
    setPdfBusy(true);
    try {
      if (data.historical === 'yes') {
        const response = await fetch(`/api/studio/original?id=${id}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('Le PDF original ne peut pas être téléchargé. Réessaie.');
        saveBlob(await response.blob(), invoicePdfFilename(data.invoiceNumber));
      } else {
        const cached = pdfBlob.current?.id === id ? pdfBlob.current.blob : null;
        // A sent invoice has its exact file in Google Drive: download that one, not a new copy with another creation date.
        const archived = !inForm && data.pdfFileId && data.unsent !== 'yes' ? await fetch(`/api/studio/original?id=${id}`, { cache: 'no-store' }).catch(() => null) : null;
        saveBlob(archived?.ok ? await archived.blob() : cached || await buildInvoicePdf(data), invoicePdfFilename(data.invoiceNumber));
      }
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Export PDF impossible. Réessaie.');
    } finally {
      setPdfBusy(false);
    }
  }

  function remove(item: RecordItem) {
    const linked = item.kind === 'contact' ? contactInvoices(records, item.id).length : 0;
    const message = linked > 0
      ? `Supprimer « ${item.data.name} » ? ${plural(linked, 'facture')} ${linked > 1 ? 'sont liées' : 'est liée'} à ce contact. ${linked > 1 ? 'Elles gardent' : 'Elle garde'} leur propre copie des coordonnées du client. Le fichier du contact ira dans la corbeille de Google Drive.`
      : item.data.issuedAt
        ? `Supprimer la facture ${item.data.invoiceNumber} ? Fais-le seulement si tu ne l’as jamais envoyée. Le numéro ${item.data.invoiceNumber} sera réutilisé pour la prochaine facture. Le fichier de la facture et son PDF iront dans la corbeille de Google Drive.`
        : `Supprimer « ${item.data.name} » ? Le fichier ira dans la corbeille de Google Drive.`;
    if (!window.confirm(message)) return;
    if (createdId === item.id) setCreatedId(null);
    queueJob({ id: item.id, kind: item.kind, action: 'delete', value: '', fields: {}, changes: {}, label: item.kind === 'invoice' ? invoiceLabel(item, records) : item.data.name, ...(item.kind === 'invoice' ? { lane: 'numbers' } : {}) });
  }
  /** Builds a register from the loaded records and downloads it in the browser. */
  function downloadRegister(kind: 'revenue' | 'purchases') {
    const { filename, csv } = kind === 'revenue' ? revenueRegister(counted, registerYear) : purchaseRegister(counted, registerYear);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function exportBackup() {
    setBackupBusy(true); setError(''); setBackupNotice('');
    try {
      const response = await fetch('/api/studio/backup', { cache: 'no-store' });
      if (!response.ok) { const body = await response.json(); throw new Error(body.error); }
      const blob = await response.blob(); const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `studio-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupNotice('Téléchargement lancé. Conserve ce fichier confidentiel dans un endroit sûr. Il ne contient pas les PDF des factures, qui restent dans Google Drive, ni les fiches illisibles.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Sauvegarde impossible.'); } finally { setBackupBusy(false); }
  }
  async function importBackup(file: File | undefined) {
    if (!file) return;
    if (file.size > 4_000_000) { setError('Le fichier dépasse la taille autorisée de 4 Mo.'); return; }
    if (!window.confirm('Importer cette sauvegarde ? Les éléments existants ne seront pas écrasés.')) return;
    setBackupBusy(true); setError(''); setBackupNotice('');
    try {
      const response = await fetch('/api/studio/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await file.text() });
      const result = await response.json(); if (!response.ok) throw new Error(result.error);
      await load(); setBackupNotice(`${result.inserted} élément(s) importé(s), ${result.skipped} déjà présent(s) conservé(s).`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Restauration impossible.'); } finally { setBackupBusy(false); }
  }
    // A record being created cannot be opened or linked yet.
  const healthy = records.filter(r => !r.problem && !r.creating); const problems = records.filter(r => r.problem);
  const projects = sortProjects(healthy.filter(r => r.kind === 'project')); const contacts = healthy.filter(r => r.kind === 'contact'); const invoiceItems = records.filter(r => r.kind === 'invoice');
  function selectInvoiceClient(id: string) {
    setFormError(current => current?.field === 'client' || current?.field === 'clientAddress' ? null : current);
    setEditing(current => {
      if (!current || current.kind !== 'invoice') return current;
      if (!id) return { ...current, data: { ...current.data, clientId: '' } };
      const contact = contacts.find(item => item.id === id);
      return contact ? { ...current, data: copyClientToInvoice(current.data, contact) } : current;
    });
  }
  /** Amount and date are required for a new expense; older files without them stay editable. */
  const requiredNewExpense = (key: string) => editing?.kind === 'expense' && !editing.id && (key === 'amount' || key === 'date');
  function newInvoiceForContact() {
    const contact = contacts.find(item => item.id === editing?.id);
    if (!contact) return;
    navigate('invoice');
    openEditor({ kind: 'invoice', data: copyClientToInvoice(newInvoice(profile), contact) });
  }
  function updateInvoiceLines(lines: InvoiceLine[]) {
    setFormError(current => current?.field === 'lines' ? null : current);
    setEditing(current => {
      if (!current || current.kind !== 'invoice') return current;
      const total = linesTotal(lines);
      const amount = total === null ? '' : formatCents(total);
      return { ...current, data: { ...current.data, items: JSON.stringify(lines), name: lines[0]?.name || '', amount, ...(current.data.amountBeforeTax && (!current.data.vat || Number(current.data.vat.replace(',', '.')) === 0) ? { amountBeforeTax: amount } : {}) } };
    });
  }
  function updateField(key: string, value: string) {
    setFormError(current => current?.field === key || ((key === 'dueDateMode' || key === 'issueDate') && current?.field === 'dueDate') ? null : current);
    setEditing(current => {
      if (!current) return current;
      const data = { ...current.data, [key]: value };
      let customDueDate = current.customDueDate;
      if (current.kind === 'gain') {
        // Time counts in hours; anything else cannot. A dollar starts with the rate of the settings.
        if (key === 'type' && value === extraType) { if (!data.startedAt) data.startedAt = parisDate(); }
        // Work outside the mission has no figures: coming back to a gain starts from the usual ones.
        else if (key === 'type' && current.data.type === extraType) for (const [name, start] of Object.entries(newGain())) if (!data[name]) data[name] = start;
        if (key === 'type' && (value === 'Temps gagné') !== (data.unit === 'heures')) { data.unit = value === 'Temps gagné' ? 'heures' : '€'; data.unitValue = ''; }
        if (key === 'unit') data.unitValue = value === '$' ? settings.dollarValue : '';
        if (key === 'projectId') data.includedIn = '';
        if ((key === 'approvedBy' || key === 'approvedAt') && !value) data.publicOk = '';
      }
      if (current.kind === 'invoice') {
        if (key === 'status') {
          data.paymentUnconfirmed = '';
          data.paidAt = value === 'Payé' ? current.initialData.paidAt || parisDate() : '';
        }
        if (key === 'amount' && data.amountBeforeTax && (!data.vat || Number(data.vat.replace(',', '.')) === 0)) {
          data.amountBeforeTax = value;
        }
        if (key === 'clientAddress') data.clientAddressSource = 'manual';
        if (key === 'dueDateMode') {
          if (current.data.dueDateMode !== 'default') customDueDate = current.data.dueDate;
          if (value === 'custom') data.dueDate = customDueDate ?? current.data.dueDate;
        }
        if ((key === 'issueDate' || key === 'dueDateMode') && data.dueDateMode === 'default') {
          data.dueDate = dueDateAfter(data.issueDate, invoiceSettings(profile).dueDays);
        }
      }
      return { ...current, data, customDueDate };
    });
  }
  // A sent invoice edited afterwards stays in the money totals (its data is readable); only unreadable files are left out.
  const counted = records.filter(r => !r.problem || r.problem === modifiedAfterSendProblem);
  const revenue = revenueTotals(counted); const expenses = healthy.filter(r => r.kind === 'expense' && r.data.status === 'Payé');
  const today = parisDate();
  const collection = collectionSummary(counted, today);
  const deletableInvoice = deletableInvoiceId(invoiceItems);
  const periodRevenue = declarableRevenue(counted, revenuePeriod, today);
  const periodExpenses = expensePeriodTotal(healthy, expensePeriod, today);
  const periodPotential = potentialRevenue(counted, revenuePeriod, today);
  const shownProjects = overviewProjects(projects);
  function pushRoute(next: Section, filter: InvoiceFilter, replace = false) {
    const hash = routeHash({ section: next, filter });
    if (hash !== window.location.hash) window.history[replace ? 'replaceState' : 'pushState'](null, '', hash || `${window.location.pathname}${window.location.search}`);
  }
  function navigate(next: Section, filter: InvoiceFilter = 'all') { showRoute(next, filter); pushRoute(next, filter); }
  const todo = todoList(counted, today);
  const todoLimit = 5;
  const openById = (id: string) => { const item = records.find(record => record.id === id); if (item) openRecord(item); };
  const todoPanel = <section className="studio-panel studio-todo" aria-labelledby="studio-todo-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">AUJOURD’HUI</p><h2 id="studio-todo-title">À faire</h2></div></div>
    {todoCount(todo) ? <ul className="studio-todo-list">
      {todo.late.slice(0, todoLimit).map(item => <li key={`late-${item.id}`}><button type="button" className="studio-todo-row" onClick={() => navigate('invoice', 'late')}><span className="studio-project-icon"><AlarmClock size={17}/></span><span><strong>{[item.number, item.client].filter(Boolean).join(' · ')}</strong><small>{item.cents === null ? '' : `${money(item.cents)} · `}{plural(item.days, 'jour')} de retard</small></span><span className="studio-tag studio-tag-late">À relancer</span></button></li>)}
      {todo.late.length > todoLimit && <li><button type="button" className="studio-todo-more" onClick={() => navigate('invoice', 'late')}>Voir les {todo.late.length} factures en retard</button></li>}
      {todo.unsent.slice(0, todoLimit).map(item => <li key={`unsent-${item.id}`}><button type="button" className="studio-todo-row" onClick={() => openById(item.id)}><span className="studio-project-icon"><ReceiptText size={17}/></span><span><strong>{[item.number, item.client].filter(Boolean).join(' · ')}</strong><small>{item.cents === null ? 'Pas encore envoyée' : `${money(item.cents)} · pas encore envoyée`}</small></span><span className="studio-tag">À envoyer</span></button></li>)}
      {todo.unsent.length > todoLimit && <li><button type="button" className="studio-todo-more" onClick={() => navigate('invoice', 'unsent')}>Voir les {todo.unsent.length} factures à envoyer</button></li>}
      {todo.dated.slice(0, todoLimit).map(item => <li key={`dated-${item.id}`}><button type="button" className="studio-todo-row" onClick={() => openById(item.id)}><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : <BriefcaseBusiness size={17}/>}</span><span><strong>{item.name}</strong><small>{item.next ? `${item.next} · ` : ''}<time dateTime={item.date} className={isDue(item.date, today) ? 'studio-next-late' : undefined}>{isDue(item.date, today) ? 'à faire depuis le' : 'pour le'} {shortDate(item.date)}</time></small></span><span className="studio-tag">{item.kind === 'contact' ? 'Contact' : 'Projet'}</span></button></li>)}
      {todo.dated.length > todoLimit && <li><p className="studio-todo-more">Et {plural(todo.dated.length - todoLimit, 'autre action')} dans les 7 jours.</p></li>}
    </ul> : <p className="studio-todo-empty">Rien à faire pour le moment.</p>}</section>;
  const successor = editing?.id ? replacements.get(editing.id) : undefined;
  const predecessor = editing?.data.issuedAt && editing.data.replacesInvoiceId
    ? records.find(item => item.id === editing.data.replacesInvoiceId) : undefined;
  const correctionProblem = editing?.kind === 'invoice' && editing.data.issuedAt && editing.initialData.unsent !== 'yes'
    ? invoiceRectificationProblem(editing.initialData) : null;
  const settings = valueSettings(profile);
  const gains = useMemo(() => records.filter(item => item.kind === 'gain' && !item.problem), [records]);
  const gainFacts = useMemo(() => new Map(gainTotals(gains, parisDate()).facts.map(fact => [fact.id, fact])), [gains]);
  const projectNames = new Map(projects.map(item => [item.id, item.data.name]));
  const tracked = projects.filter(item => item.data.category === trackedCategory && item.data.status !== 'Terminé')
    .map(item => ({ id: item.id, name: item.data.name, value: projectValue(item, gains, invoiceItems, settings, today) }));
  const openValue = (id: string) => { const item = records.find(record => record.id === id); if (item) openRecord(item, 'value'); };
  // The open project is judged with what is typed in its form, before it is saved.
  const openProjectValue = editing?.kind === 'project' ? projectValue({ id: editing.id, data: editing.data }, gains, invoiceItems, settings, today) : null;
  const creatingIds = new Set(records.filter(item => item.creating).map(item => item.id));
  const projectAchievements = editing?.kind === 'project' ? parseAchievements(editing.data.achievements)?.length || 0 : 0;
  const shownTabs = projectTabs.filter(tab => tab.key !== 'pitch' || editing?.data.category === trackedCategory);
  const missingLabel = missingNumbersLabel(missing);
  const createdInvoice = createdId ? records.find(item => item.id === createdId && !item.creating) : undefined;
  const savingIds = new Set(pendingJobs.map(job => job.id));
  const orphanPdfs = drivePdfs.filter(pdf => !pdf.invoiceId);
  // Nothing to preview for an imported original (its PDF exists) or a sent invoice (its PDF is in Drive).
  const previewable = editing?.kind === 'invoice' && editing.data.historical !== 'yes' && (!editing.data.issuedAt || editableInvoiceOpen) && !successor;
  const settledInvoice = editing?.kind === 'invoice' && (paymentStatus(editing.initialData.status) === 'Payé' || !!editing.initialData.paidAt);
  function gainAmount(item: RecordItem) {
    if (item.data.type === extraType) return Number(item.data.hours) > 0 ? hoursText(Number(item.data.hours)) : '';
    const cents = gainFacts.get(item.id)?.perYearCents;
    return cents === null || cents === undefined ? '' : `${euroText(cents, true)} ${item.data.period === 'une fois' ? 'une fois' : 'par an'}`;
  }
  const matched = useMemo(() => {
    const states = section === 'invoice' ? invoiceFilters.find(filter => filter.key === invoiceFilter)?.states : undefined;
    const filtered = records.filter(r => r.kind === section
      && (!states || (!r.problem && !replacements.has(r.id) && states.includes(collectionState(r.data, parisDate()) as CollectionState)))
      && (section !== 'project' || r.problem || !!query || filterProjects([r], projectFilter).length > 0)
      && matchesSearch(r.data, query));
    if (section === 'invoice') filtered.sort((a,b) => (b.data.issueDate || b.data.date || '').localeCompare(a.data.issueDate || a.data.date || '') || (b.data.invoiceNumber || '').localeCompare(a.data.invoiceNumber || '', 'fr', { numeric: true }) || a.id.localeCompare(b.id));
    if (section === 'expense') return sortExpenses(filtered);
    if (section === 'project') return [...sortProjects(filtered.filter(r => !r.problem)), ...filtered.filter(r => r.problem)];
    return filtered;
  }, [records, section, query, invoiceFilter, projectFilter, replacements]);
  const visible = section === 'invoice' ? matched.slice(0, invoiceLimit) : matched;
  /** Moves to a section and keeps it in the URL hash, so reload and the back button return to it. */
  if (!auth) return <main id="main-content" className="studio-login"><div className="studio-login-card"><div className="studio-mark">w<span>.</span></div><p className="studio-eyebrow">ESPACE PRIVÉ</p><h1>Bienvenue dans ton studio.</h1><p>Retrouve tes projets et ton activité au même endroit.</p><div className="studio-login-actions">{devLogin ? <button type="button" className="studio-primary" disabled={opening} onClick={() => void openLocal()}>{opening ? 'Ouverture…' : 'Ouvrir en local'}</button> : <a className="studio-primary" href="/api/studio/auth/login">Se connecter avec Google</a>}{(error || loginError) && <p className="studio-error" role="alert">{error || (loginError && (loginMessages[loginError] || loginError))}{error && lost.length > 0 && ` Non enregistré : ${lost.join(', ')}.`}</p>}</div><Link href="/">← Retour au portfolio</Link></div></main>;
  const current = sections.find(s => s.key === section)!;
  return <div className="studio-shell"><aside className="studio-sidebar" inert={dialogOpen}><a href="/studio" className="studio-brand"><span className="studio-mark">w<span>.</span></span><span>Studio<small>ESPACE DE TRAVAIL</small></span></a><p className="studio-nav-label">MON ACTIVITÉ</p><nav aria-label="Navigation du studio">{sections.map(({ key, label, icon: Icon }) => <button key={key} className={section === key ? 'active' : ''} onClick={() => navigate(key)} aria-current={section === key ? 'page' : undefined}><Icon size={18} strokeWidth={1.7} />{label}</button>)}</nav><div className="studio-sidebar-bottom"><span className="studio-avatar">W</span><span>Wael Chatoui<small>Espace personnel</small></span><button aria-label="Se déconnecter" onClick={logout}><LogOut size={17}/></button></div></aside>
    <main id="main-content" className="studio-main" inert={dialogOpen}><header className="studio-topbar"><span>ESPACE PERSONNEL <span className="studio-slash">/</span> <strong>{current.label}</strong></span><div className="studio-topbar-actions"><Link href="/">Voir le portfolio <ArrowUpRight size={15}/></Link><button onClick={logout} className="studio-mobile-logout" aria-label="Se déconnecter"><LogOut size={17}/></button></div></header><div className="studio-content"><div className="studio-heading"><div><p className="studio-eyebrow">TON ESPACE DE TRAVAIL</p><h1>{section === 'overview' ? 'Bonjour Wael,' : section === 'backup' ? 'Réglages et sauvegardes' : current.label}</h1><p>{section === 'overview' ? 'Une vue claire sur tes projets et ton activité.' : section === 'backup' ? 'Tes coordonnées de facturation, une copie de tes données et les registres.' : forms[section].intro}</p></div>{section !== 'overview' && section !== 'backup' && <button className="studio-primary" disabled={loading} onClick={() => openEditor({ kind: section, data: section === 'invoice' ? newInvoice(profile) : section === 'expense' ? { status: 'Payé' } : section === 'gain' ? newGain() : {} })}><Plus size={17}/> Ajouter {section === 'invoice' ? 'une facture' : section === 'expense' ? 'une dépense' : `un ${forms[section].singular}`}</button>}</div>
    {section === 'invoice' && !loading && <button className="studio-import-invoice" onClick={()=>openEditor({kind:'invoice',data:newImportedInvoice(profile)})}>Importer une facture existante</button>}
    {error && !editing && <div className="studio-notice error" role="alert">{error} <button onClick={() => void load()}>Recharger</button></div>}
    {loading ? <div className="studio-empty">Chargement de ton espace…</div> : error && records.length === 0 ? <div className="studio-empty">Les données ne sont pas disponibles.</div> : section === 'overview' ? <>{missingLabel && <div className="studio-notice" role="status">{missingLabel}</div>}<ValueAlerts projects={tracked} onOpen={openValue}/>{problems.length > 0 && <div className="studio-notice error" role="status">{plural(problems.length, 'fichier')} à corriger dans Google Drive, {problems.length > 1 ? 'signalés dans leur section et absents des totaux' : 'signalé dans sa section et absent des totaux'}. Une facture modifiée après son envoi reste comptée. L’historique du fichier dans Google Drive garde la version précédente.</div>}{todoPanel}<div className="studio-stats"><button type="button" onClick={() => navigate('invoice', 'due')}><span>À encaisser</span><strong>{money(collection.toCollect)}</strong><small><Hourglass size={14}/> {collection.toCollectCount ? plural(collection.toCollectCount, 'facture envoyée') : 'Rien en attente'}{collection.unsentCount > 0 && ` · ${plural(collection.unsentCount, 'non envoyée')}`}</small></button><button type="button" className={collection.lateCount ? 'studio-stat-alert' : ''} onClick={() => navigate('invoice', 'late')}><span>En retard</span><strong>{money(collection.late)}</strong><small><AlarmClock size={14}/> {collection.lateCount ? `${plural(collection.lateCount, 'facture')} à relancer` : 'Aucun retard'}</small></button><button type="button" onClick={() => navigate('expense')}><span>Dépenses déjà payées</span><strong>{money(sum(expenses))}</strong><small><ArrowUpRight size={14}/> Voir les dépenses</small></button></div><ValueOverview projects={tracked} profile={profile} base={profileBase} onOpen={openValue} onSaved={async () => { await load(); }}/><section className="studio-panel studio-revenue" aria-labelledby="studio-revenue-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">URSSAF</p><h2 id="studio-revenue-title">Chiffre d’affaires à déclarer</h2></div><label><span className="sr-only">Période du chiffre d’affaires</span><select value={revenuePeriod} onChange={event => setRevenuePeriod(event.target.value as RevenuePeriod)}>{revenuePeriods.map(period => <option key={period.key} value={period.key}>{period.label}</option>)}</select></label></div><div className="studio-revenue-body"><strong>{money(periodRevenue.total)}</strong><p>{periodRevenue.count ? plural(periodRevenue.count, 'facture encaissée') : 'Aucun encaissement'} du {shortDate(periodRevenue.from)} au {shortDate(periodRevenue.to)}, sur les factures cochées « À déclarer ».</p>{periodRevenue.withoutPaymentDate > 0 && <p className="studio-revenue-warning">{plural(periodRevenue.withoutPaymentDate, 'facture')} sans date d’encaissement : la date de facture est utilisée. Renseigne la date dans la fiche pour un montant exact.</p>}{collection.unconfirmedCount > 0 && <p className="studio-revenue-warning">{plural(collection.unconfirmedCount, 'facture importée')} avec un paiement à confirmer, non comptée{collection.unconfirmedCount > 1 ? 's' : ''}.</p>}<UrssafEstimate records={counted} period={revenuePeriod} today={today} profile={profile} base={profileBase} onSaved={async () => { await load(); }}/><div className="studio-revenue-potential"><span>Si toutes les factures de la période étaient payées</span><strong>{money(periodPotential.total)}</strong><small>{periodPotential.count ? `${plural(periodPotential.count, 'facture émise')} sur la période, à déclarer ou non` : 'Aucune facture émise sur la période'}{periodPotential.undeclaredCount > 0 && `, dont ${money(periodPotential.undeclared)} sur ${plural(periodPotential.undeclaredCount, 'facture')} hors déclaration`}. Datées par la date de facture.</small></div><p className="studio-revenue-total"><ArrowDownLeft size={14}/> Encaissé au total sur les factures à déclarer : {money(revenue.declared)}</p></div></section><section className="studio-panel studio-visits" aria-labelledby="studio-visits-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">TON PORTFOLIO</p><h2 id="studio-visits-title">Visites du site</h2></div><a className="studio-visits-link" href={analyticsDashboardUrl} target="_blank" rel="noreferrer">Ouvrir les statistiques ↗</a></div><div className="studio-visits-body"><AnalyticsPreference/></div></section><div className="studio-overview-grid"><section className="studio-panel"><div className="studio-panel-head"><div><p className="studio-eyebrow">À GARDER EN VUE</p><h2>Tes projets</h2></div><button onClick={() => navigate('project')}>Tout voir →</button></div>{shownProjects.length ? <div className="studio-project-list">{shownProjects.slice(0, 6).map(p => <button className="studio-project-row" key={p.id} onClick={() => openRecord(p)}><span className="studio-project-icon"><BriefcaseBusiness size={17}/></span><span><strong>{p.data.name}</strong><small>{p.data.next || p.data.category || (p.data.nextDate ? '' : 'Prochaine action à préciser')}{p.data.nextDate && <>{p.data.next ? ' · ' : ''}<time dateTime={p.data.nextDate} className={isDue(p.data.nextDate, today) ? 'studio-next-late' : undefined}>pour le {shortDate(p.data.nextDate)}</time></>}</small></span><span className="studio-tag">{p.data.priority || 'À définir'}</span></button>)}</div> : <div className="studio-empty">Ajoute ton premier projet pour commencer.</div>}</section></div></> : section === 'backup' ? <><BillingProfileForm key={profile?.invoiceSequence || 'unset'} profile={profile} base={profileBase} onSaved={async () => { await load(); }}/><InvoiceSettingsForm profile={profile} base={profileBase} onSaved={async () => { await load(); }}/><div className="studio-panel studio-backup"><p className="studio-eyebrow">TES DONNÉES</p><h2>Une copie à conserver chez toi</h2><p>Télécharge régulièrement une copie de tes projets, gains, contacts, factures et dépenses. Le fichier contient des informations privées : conserve-le dans un espace protégé. Tes fiches existent aussi comme fichiers dans ton Google Drive, qui garde leurs versions précédentes.</p><button className="studio-primary" disabled={backupBusy} onClick={() => void exportBackup()}>Télécharger la sauvegarde</button><div className="studio-divider"/><section className="studio-registers" aria-labelledby="studio-registers-title"><h2 id="studio-registers-title">Registres</h2><p>Le livre des recettes et le registre des achats d’une année, au format CSV pour Excel.</p><label className="studio-register-year"><span>Année</span><select value={registerYear} onChange={event => setRegisterYear(Number(event.target.value))}>{registerYears(counted, Number(today.slice(0, 4))).map(year => <option key={year} value={year}>{year}</option>)}</select></label><div className="studio-register-actions"><button type="button" className="studio-secondary" onClick={() => downloadRegister('revenue')}>Livre des recettes {registerYear}</button><button type="button" className="studio-secondary" onClick={() => downloadRegister('purchases')}>Registre des achats {registerYear}</button></div><p>Une facture sans date d’encaissement est classée à sa date de facture et signalée dans la dernière colonne.</p></section><div className="studio-divider"/><h2>Importer une sauvegarde</h2><p>Les éléments absents seront ajoutés. Les éléments déjà présents ne seront ni modifiés ni remplacés.</p><label className="studio-file-label">Choisir un fichier JSON<input type="file" accept="application/json,.json" disabled={backupBusy} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void importBackup(file); }}/></label>{backupNotice && <p className="studio-backup-notice" role="status">{backupNotice}</p>}</div></> : <><div className="studio-section-bar"><div>{section === 'invoice' ? <><strong>{visible.length}</strong> sur <strong>{matched.length}</strong> {matched.length > 1 ? 'factures' : 'facture'}</> : <><strong>{visible.length}</strong> {visible.length > 1 ? 'éléments' : 'élément'}</>}</div><label className="studio-search"><Search size={17}/><span className="sr-only">Rechercher</span><input value={query} onChange={e => {setQuery(e.target.value); setInvoiceLimit(invoicePage);}} placeholder="Rechercher…" /></label></div>{section === 'project' && <div className="studio-invoice-filters" role="group" aria-label="Filtrer les projets">{projectFilters.map(filter => <button key={filter.key} type="button" aria-pressed={projectFilter === filter.key} onClick={() => setProjectFilter(filter.key)}>{filter.label}</button>)}</div>}{section === 'invoice' && <div className="studio-invoice-filters" role="group" aria-label="Filtrer les factures">{invoiceFilters.map(filter => <button key={filter.key} type="button" aria-pressed={invoiceFilter === filter.key} onClick={() => { setInvoiceFilter(filter.key); setInvoiceLimit(invoicePage); pushRoute('invoice', filter.key, true); }}>{filter.label}{filter.key === 'unsent' && collection.unsentCount > 0 && <span>{collection.unsentCount}</span>}{filter.key === 'due' && collection.toCollectCount > 0 && <span>{collection.toCollectCount}</span>}{filter.key === 'late' && collection.lateCount > 0 && <span>{collection.lateCount}</span>}</button>)}</div>}{section === 'invoice' && <>{orphanPdfs.length > 0 && <details className="studio-profile studio-drive-pdfs"><summary>PDF dans Google Drive sans fiche ({orphanPdfs.length})</summary><p>Ces PDF sont dans ton dossier de factures, mais aucune fiche du Studio ne leur correspond.</p><ul>{orphanPdfs.map(pdf => <li key={`${pdf.folder}/${pdf.name}`}><span>{pdf.folder}</span> {pdf.name}</li>)}</ul></details>}{drivePdfsError && <p className="studio-drive-pdfs-error" role="status">{drivePdfsError}</p>}</>}{section === 'expense' && <section className="studio-panel studio-expense-total" aria-labelledby="studio-expense-total-title"><div className="studio-panel-head"><div><h2 id="studio-expense-total-title">Total des dépenses</h2></div><label><span className="sr-only">Période des dépenses</span><select value={expensePeriod} onChange={event => setExpensePeriod(event.target.value as RevenuePeriod)}>{revenuePeriods.map(period => <option key={period.key} value={period.key}>{period.label}</option>)}</select></label></div><div className="studio-revenue-body"><strong>{money(periodExpenses.total)}</strong><p>{periodExpenses.count ? plural(periodExpenses.count, 'dépense') : 'Aucune dépense'} du {shortDate(periodExpenses.from)} au {shortDate(periodExpenses.to)}, payées ou non. Les dépenses sans date ne sont pas comptées.</p></div></section>}<div className="studio-panel studio-list" id="studio-record-list">{visible.length ? visible.map(item => item.problem ? <div className="studio-list-row studio-problem-row" key={item.id}><div className="studio-list-main"><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : item.kind === 'project' ? <FolderKanban size={17}/> : item.kind === 'gain' ? <TrendingUp size={17}/> : <ReceiptText size={17}/>}</span><span><strong>{item.kind === 'invoice' ? [item.data.invoiceNumber || 'Numéro à définir', item.data.client].filter(Boolean).join(' ') : item.data.name || 'Fichier à corriger'}</strong><small>À corriger dans Google Drive</small></span></div><div className="studio-problem"><p role="status">{item.problem}</p>{item.driveUrl && <a href={item.driveUrl} target="_blank" rel="noreferrer">Ouvrir dans Google Drive ↗</a>}</div></div> : <div className={item.kind === 'invoice' ? 'studio-list-row studio-invoice-row' : 'studio-list-row'} key={item.id}><button className="studio-list-main" disabled={item.creating} onClick={() => openRecord(item)}><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : item.kind === 'project' ? <FolderKanban size={17}/> : item.kind === 'gain' ? <TrendingUp size={17}/> : <ReceiptText size={17}/>}</span><span>{item.kind === 'invoice' ? <><strong className="studio-invoice-title"><span>{item.data.invoiceNumber || 'Numéro à définir'}</span>{' '}<span>{item.data.client || 'Client à préciser'}</span></strong><small>{item.data.name}{item.data.replacesInvoiceNumber && ` · Rectifie ${item.data.replacesInvoiceNumber}`}{item.data.issueDate && <> · <time dateTime={item.data.issueDate}>{shortDate(item.data.issueDate)}</time></>}{item.data.issuedAt && !replacements.has(item.id) && item.data.declared === 'yes' && (collectionState(item.data, today) === 'paid' ? item.data.paidAt && <> · payée le <time dateTime={item.data.paidAt}>{shortDate(item.data.paidAt)}</time></> : item.data.dueDate && <> · échéance <time dateTime={item.data.dueDate}>{shortDate(item.data.dueDate)}</time></>)}</small></> : item.kind === 'expense' ? <><strong>{item.data.name}</strong><small>{item.data.date ? <time dateTime={item.data.date}>{shortDate(item.data.date)}</time> : 'Sans date'}{[item.data.category, item.data.paymentMode, item.data.status].filter(Boolean).map(part => ` · ${part}`).join('')}</small></> : item.kind === 'gain' ? <><strong>{item.data.name}</strong><small>{[projectNames.get(item.data.projectId) || 'Projet à choisir', ...(item.data.type === extraType ? [item.data.startedAt && shortDate(item.data.startedAt)] : [item.data.type, item.data.state])].filter(Boolean).join(' · ')}</small></> : <><strong>{item.data.name}</strong><small>{item.data.next || item.data.client || item.data.company || item.data.category || (item.data.nextDate ? '' : 'Aucun détail')}{item.data.nextDate && <>{item.data.next ? ' · ' : ''}<time dateTime={item.data.nextDate} className={isDue(item.data.nextDate, today) ? 'studio-next-late' : undefined}>pour le {shortDate(item.data.nextDate)}</time></>}</small></>}</span></button><span className="studio-row-amount">{item.kind === 'gain' ? gainAmount(item) : item.data.amount ? money(cents(item.data.amount)) : ''}</span>{item.kind === 'invoice' && (!item.data.issuedAt || replacements.has(item.id) ? <span aria-hidden="true"/> : <label className="studio-declaration"><input type="checkbox" checked={item.data.declared === 'yes'} aria-label={`À déclarer : ${item.data.invoiceNumber || item.data.name}, ${item.data.client || 'client à préciser'}`} onChange={event => updateInvoiceTracking(item, 'declaration', event.target.checked ? 'yes' : '')}/><span>À déclarer</span></label>)}{replacements.has(item.id)
      ? <span className="studio-tag">Remplacée par {replacements.get(item.id)?.data.invoiceNumber}</span>
      : item.kind === 'invoice' && item.data.issuedAt
      ? <select className="studio-payment-status" aria-label={`Paiement : ${item.data.invoiceNumber || item.data.name}`}
          value={item.data.unsent === 'yes' ? 'unsent' : item.data.paymentUnconfirmed === 'yes' ? 'unknown' : paymentStatus(item.data.status)}
          onChange={event => event.target.value === 'Payé' ? setPaying({ id: item.id, date: today, method: invoicePaymentMethod(item.data) }) : updateInvoiceTracking(item, 'payment', event.target.value)}>
          {item.data.unsent === 'yes' && <option value="unsent" disabled>Non envoyée</option>}
          {item.data.paymentUnconfirmed === 'yes' && <option value="unknown" disabled>Paiement à confirmer</option>}
          <option value="Non payé">{item.data.unsent === 'yes' ? 'Envoyée, non payée' : 'Non payé'}</option><option value="Payé">Payé</option>
        </select>
      : item.creating ? <span className="studio-tag">Création en cours…</span>
      : item.kind === 'gain' ? <span className="studio-tag" data-value={gainFacts.get(item.id)?.standing === 'counted' ? 'green' : undefined}>{standingLabels[gainFacts.get(item.id)?.standing || 'incomplete']}</span>
      : <span className="studio-tag">{item.kind === 'invoice' ? paymentStatus(item.data.status) : item.data.status || 'À préciser'}</span>}
    {paying?.id === item.id && <form className="studio-paid-date" onSubmit={event => { event.preventDefault(); confirmPayment(item); }}
      onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); setPaying(null); } }}>
      <label>Encaissée le <input type="date" required autoFocus min={item.data.issueDate || undefined} max={today} value={paying.date}
        onChange={event => setPaying({ ...paying, date: event.target.value })}/></label>
      <label>Mode de paiement <select value={paying.method} onChange={event => setPaying({ ...paying, method: event.target.value })}>{invoicePaymentMethods.map(method => <option key={method} value={method}>{method}</option>)}</select></label>
      <button type="submit" className="studio-secondary">Valider</button>
      <button type="button" onClick={() => setPaying(null)}>Annuler</button>
    </form>}
    <span className="studio-row-extra">{item.kind === 'invoice' && !replacements.has(item.id) && collectionState(item.data, today) === 'late' && <span className="studio-tag studio-tag-late">En retard · {plural(daysLate(item.data.dueDate, today), 'jour')}{lastReminder(item.data) && ` · relancée le ${shortDate(lastReminder(item.data))}`}</span>}{item.kind === 'invoice' && !replacements.has(item.id) && collectionState(item.data, today) === 'late' && <InvoiceReminder data={item.data} today={today} label={invoiceLabel(item, records)} onNote={day => noteReminder(item, day)}/>}{item.kind === 'invoice' && item.data.numberConflict === 'yes' && <span className="studio-tag">Numéro en doublon</span>}{item.pdfMissing && <><span className="studio-tag studio-tag-late">PDF absent de Google Drive</span><button type="button" className="studio-secondary" onClick={() => queueJob({ id: item.id, kind: 'invoice', action: 'pdf', value: '', fields: {}, changes: {}, label: invoiceLabel(item, records) })} disabled={savingIds.has(item.id)}>Envoyer le PDF vers Google Drive</button></>}{!item.creating && (!item.data.issuedAt || item.id === deletableInvoice) && !replacements.has(item.id) && <button className="studio-delete" onClick={() => remove(item)} aria-label={`Supprimer ${item.kind === 'invoice' && item.data.invoiceNumber ? `la facture ${item.data.invoiceNumber}` : item.data.name}`}>Supprimer</button>}</span></div>) : <div className="studio-empty">{query ? 'Aucun résultat pour cette recherche.' : section === 'invoice' && invoiceFilter !== 'all' ? 'Aucune facture dans ce filtre.' : section === 'project' && projectFilter !== 'all' && projects.length ? 'Aucun projet dans ce filtre.' : `${section === 'invoice' || section === 'expense' ? 'Aucune' : 'Aucun'} ${forms[section].singular} pour le moment.`}</div>}</div>{section === 'invoice' && missing.length > 0 && <details className="studio-missing-numbers"><summary>{missingNumbersSummary(missing)}</summary><p>{missingLabel}</p></details>}{section === 'invoice' && visible.length < matched.length && <div className="studio-load-more"><button type="button" aria-controls="studio-record-list" onClick={()=>setInvoiceLimit(n=>n+invoicePage)}>Voir plus</button></div>}</>}
    </div></main>
    <div className="studio-toasts">
      <div role="alert">{failures.map(failure => { const { job, reason } = failure; return <div className="studio-toast" key={`${job.id}:${job.action}:${job.action === 'send' || job.action === 'reminder' ? job.value : ''}`}>
        <p><strong>{job.label} : {failureTitles[job.action]}</strong>{reason}</p>
        {holdsTyping(job)
          ? <button type="button" disabled={dialogOpen} onClick={() => reopenFailure(failure)}>Rouvrir</button>
          : <button type="button" disabled={editing?.id === job.id && dirty} onClick={() => queueJob(job)}>Réessayer</button>}
        <button type="button" aria-label={`Fermer l’erreur de ${job.label}`} onClick={() => closeFailure(job)}><X size={17}/></button>
      </div>; })}</div>
      {createdInvoice && <div className="studio-toast studio-toast-done">
        <p role="status"><strong>{createdInvoice.data.invoiceNumber} {createdInvoice.data.historical === 'yes' ? 'importée' : createdInvoice.data.unsent === 'yes' ? 'créée, à transmettre au client' : 'marquée comme envoyée'}</strong>{createdInvoice.data.pdfFileId && 'PDF enregistré dans Google Drive.'}</p>
        <button type="button" disabled={pdfBusy} onClick={() => void exportInvoice(createdInvoice.id, createdInvoice.data)}>{pdfBusy ? 'Préparation…' : 'Télécharger'}</button>
        <button type="button" aria-label="Fermer la confirmation" onClick={() => setCreatedId(null)}><X size={17}/></button>
      </div>}
      <p className="studio-saving" role="status">{savingIds.size > 0 && `${plural(savingIds.size, 'fiche')} en cours d’enregistrement…`}</p>
    </div>
    {editing && <div className="studio-modal-backdrop" onClick={event => {
      if (event.target === event.currentTarget) closeEditor();
    }}>
      <div ref={dialogRef} className={`studio-modal${editing.kind === 'invoice' ? ' studio-modal-invoice' : ''}`}
        role="dialog" aria-modal="true" aria-labelledby="studio-modal-title">
        <div className="studio-modal-head">
          <h2 id="studio-modal-title">{editing.kind === 'invoice'
            ? editing.data.invoiceNumber && editing.data.issuedAt ? `${editing.data.replacesInvoiceId ? 'Rectificative' : 'Facture'} ${editing.data.invoiceNumber}`
              : editing.data.historical === 'yes' ? 'Importer une facture' : startingCorrection ? 'Nouvelle facture rectificative' : 'Nouvelle facture'
            : editing.id && editing.data.name?.trim() ? editing.data.name
            : editing.data.type === extraType ? 'Nouveau fait hors mission'
            : `${editing.kind === 'expense' ? 'Nouvelle' : 'Nouveau'} ${forms[editing.kind].singular}`}</h2>
          <button type="button" className="studio-modal-close" aria-label="Fermer" onClick={closeEditor}><X size={20}/></button>
        </div>
        {editing.kind === 'project' && <div className="studio-tabs" role="tablist" aria-label="Contenu du projet">
          {shownTabs.map(({ key, label }) => <button key={key} type="button" role="tab" id={`studio-tab-${key}`} aria-controls="studio-tab-panel"
            aria-selected={projectTab === key} tabIndex={projectTab === key ? 0 : -1} disabled={confirmClose} onClick={() => setProjectTab(key)}
            onKeyDown={event => {
              const at = shownTabs.findIndex(tab => tab.key === key);
              const target = event.key === 'ArrowRight' ? at + 1 : event.key === 'ArrowLeft' ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? shownTabs.length - 1 : null;
              if (target === null) return;
              event.preventDefault();
              const other = shownTabs[(target + shownTabs.length) % shownTabs.length].key;
              setProjectTab(other);
              document.getElementById(`studio-tab-${other}`)?.focus();
            }}>{label}{key === 'value' && !!openProjectValue?.facts.length && <span>{openProjectValue.facts.length}</span>}{key === 'achievements' && projectAchievements > 0 && <span>{projectAchievements}</span>}</button>)}
        </div>}
        <form onSubmit={save}>
          {previewable && previewing && <InvoicePreview
            provisional={!editing.data.issuedAt}
            build={() => renderInvoicePdf(previewData(editing.data, nextNumber), { preview: true })}/>}
          <fieldset className="studio-modal-fields" disabled={confirmClose} hidden={previewable && previewing}>
            {editing.kind === 'invoice' && editing.data.issuedAt && <>
              {successor ? <div className="studio-correction-notice">
                <p>Facture remplacée par <strong>{successor.data.invoiceNumber}</strong>{successor.data.unsent === 'yes' ? ', à transmettre au client' : ''}.</p>
                <button type="button" className="studio-secondary" disabled={dirty} onClick={() => openRecord(successor)}>Ouvrir la rectificative</button>
              </div> : editing.initialData.unsent !== 'yes' && <div className="studio-correction-notice">
                {correctionProblem ? <p>{settledInvoice ? 'La facture a été réglée. Pour la corriger, il faut établir un avoir.' : correctionProblem}</p> : <>
                  <p>Une erreur sur cette facture ? Le Studio conserve l’original et crée une rectificative avec un nouveau numéro.</p>
                  <button type="button" className="studio-secondary" disabled={dirty} onClick={() => openEditor({
                    kind: 'invoice', data: newRectifyingInvoice(editing.id!, editing.initialData, profile),
                  })}>Créer une rectificative</button>
                </>}
              </div>}
              {predecessor && <button type="button" className="studio-secondary studio-open-original" disabled={dirty} onClick={() => openRecord(predecessor)}>
                Ouvrir la facture d’origine {predecessor.data.invoiceNumber}
              </button>}
              {editing.id && !successor && collectionState(editing.initialData, today) === 'late' && <div className="studio-correction-notice">
                <p><span className="studio-tag studio-tag-late">En retard · {plural(daysLate(editing.initialData.dueDate, today), 'jour')}{lastReminder(editing.initialData) && ` · relancée le ${shortDate(lastReminder(editing.initialData))}`}</span></p>
                <InvoiceReminder data={editing.initialData} today={today} label={invoiceLabel({ id: editing.id, data: editing.initialData } as RecordItem, records)} onNote={day => noteReminder(records.find(record => record.id === editing.id)!, day)}/>
              </div>}
              <InvoiceSendHistory key={editing.id} data={editing.initialData}
                latestDate={successor ? successor.data.issueDate : today} disabled={dirty} onSend={recordInvoiceSend} />
              {editing.id && (successor || predecessor) && <InvoiceRevisionHistory revisions={invoiceRevisionPairs(editing.id, records, replacements)} />}
            </>}
            {startingCorrection && <div className="studio-correction-notice">
              <label>
                <input type="checkbox" required checked={confirmUnpaid} onChange={event => {
                  setConfirmUnpaid(event.target.checked);
                  setFormError(null);
                }} /> J’ai vérifié qu’aucun règlement n’a été reçu pour {editing.data.replacesInvoiceNumber}.
              </label>
            </div>}
            {editing.kind === 'invoice'
              ? <InvoiceEditor data={editing.data} fieldError={formError || undefined}
                  onOriginal={data => {
                    setFormError(current => current?.field === 'sourcePdf' ? null : current);
                    setEditing(current => current ? { ...current, data: { ...current.data, ...data } } : current);
                  }}
                  suggestedNumber={nextNumber}
                  dueDays={invoiceSettings(profile).dueDays}
                  editable={editableInvoiceOpen} replaced={!!successor} contacts={contacts} projects={projects} onChange={updateField} onSelectClient={selectInvoiceClient} onLinesChange={updateInvoiceLines} />
              : editing.kind === 'gain'
              ? <GainEditor data={editing.data} error={formError || undefined} projects={projects.map(item => ({ id: item.id, name: item.data.name }))}
                  siblings={gains.filter(item => item.id !== editing.id && !item.creating && item.data.type !== extraType && item.data.projectId === editing.data.projectId).map(item => ({ id: item.id, name: item.data.name }))} onChange={updateField}/>
              : openProjectValue && projectTab === 'pitch'
              ? <div id="studio-tab-panel" role="tabpanel" aria-labelledby="studio-tab-pitch"><ProjectPitch value={openProjectValue} data={editing.data} onChange={updateField}/></div>
              : openProjectValue && projectTab === 'value'
              ? <div id="studio-tab-panel" role="tabpanel" aria-labelledby="studio-tab-value"><ProjectValuePanel value={openProjectValue} data={editing.data} saved={!!editing.id} dirty={dirty} pending={creatingIds} onChange={updateField}
                  onAddGain={type => openEditor({ kind: 'gain', data: type === extraType ? newExtra(editing.id!) : newGain(editing.id), back: editing.id })}
                  onOpenGain={gainId => { const item = gains.find(record => record.id === gainId); if (item) openRecord(item, undefined, editing.id); }}/><ProjectEarnings projectId={editing.id} invoices={invoiceItems} workedDays={editing.data.workedDays || ''} onWorkedDays={value => updateField('workedDays', value)}/></div>
              : editing.kind === 'project' && projectTab === 'achievements'
              ? <div id="studio-tab-panel" role="tabpanel" aria-labelledby="studio-tab-achievements"><ProjectAchievements value={editing.data.achievements} onChange={value => updateField('achievements', value)}/></div>
              : editing.kind === 'project' && projectTab === 'notes'
              ? <div className="studio-form-grid" id="studio-tab-panel" role="tabpanel" aria-labelledby="studio-tab-notes"><label className="wide">Notes<textarea rows={12} value={editing.data.notes || ''} onChange={event => updateField('notes', event.target.value)}/></label></div>
              : <div className="studio-form-grid" {...(editing.kind === 'project' ? { id: 'studio-tab-panel', role: 'tabpanel', 'aria-labelledby': 'studio-tab-sheet' } : {})}>{forms[editing.kind].fields.map(field => <label key={field.key} className={field.type === 'textarea' ? 'wide' : ''}>
                  {field.label}{(field.key === 'name' || requiredNewExpense(field.key)) && ' *'}
                  {field.options
                    ? <select value={editing.data[field.key] || ''} onChange={e => updateField(field.key, e.target.value)}>
                        <option value="">Choisir…</option>{field.options.map(o => <option key={o}>{o}</option>)}
                      </select>
                    : field.type === 'textarea'
                      ? <textarea rows={4} value={editing.data[field.key] || ''} onChange={e => updateField(field.key, e.target.value)}/>
                      : <input required={field.key === 'name' || requiredNewExpense(field.key)} type={field.type || 'text'} placeholder={field.placeholder} value={editing.data[field.key] || ''} onChange={e => updateField(field.key, e.target.value)}/>}
                </label>)}</div>}
            {editing.kind === 'contact' && editing.id && <ContactInvoices invoices={contactInvoices(invoiceItems, editing.id)} today={today} disabled={dirty} onNew={newInvoiceForContact}/>}
          </fieldset>
          {formError && !formError.field && <p className="studio-error studio-form-error" role="alert" tabIndex={-1}>{formError.message}</p>}
          <div className={`studio-modal-actions${editing.kind === 'invoice' ? ' studio-invoice-actions' : ''}`}>
            {confirmClose ? <>
              <p className="studio-discard-message" role="alert">Fermer et perdre les modifications de ce formulaire ?</p>
              <button type="button" onClick={discardEditor}>Fermer sans enregistrer</button>
              <button type="button" className="studio-primary studio-keep-editing" onClick={keepEditing}>Continuer la saisie</button>
            </> : previewable && previewing ? <button type="button" className="studio-primary" onClick={closePreview}>Revenir à la saisie</button> : <>
            {editing.kind === 'invoice' && (!editing.data.issuedAt || editableInvoiceOpen) && editing.data.historical !== 'yes' && <div className="studio-invoice-action-total">
              <span>Total</span><strong>{displayCents(linesTotal(linesForDraft(editing.data)), invoiceLanguage(editing.data.language))}</strong>
            </div>}
            {editing.kind === 'invoice' && editing.id && editing.data.issuedAt && <button type="button" disabled={pdfBusy}
              onClick={() => void exportInvoice(editing.id!, editing.data, true)}>{pdfBusy ? 'Préparation du PDF…' : 'Exporter en PDF'}</button>}
            {previewable && <button type="button" ref={previewButton} onClick={() => setPreviewing(true)}>Aperçu</button>}
            <button type="button" onClick={closeEditor}>{successor ? 'Fermer' : 'Annuler'}</button>
            {!successor && <button type="submit" className="studio-primary">
              {editing.kind === 'invoice' && !editing.data.issuedAt
                ? editing.data.historical === 'yes' ? 'Importer la facture' : startingCorrection ? 'Créer la rectificative' : 'Créer la facture'
                : 'Enregistrer'}
            </button>}
            </>}
          </div>
        </form>
      </div>
    </div>}
  </div>;
}
