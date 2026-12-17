'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import Link from 'next/link';
import { copyClientToInvoice } from '@/lib/studio-billing';
import { revenueTotals } from '@/lib/studio-revenue';
import InvoiceEditor from './invoice-editor';
import InvoiceRevisionHistory from './invoice-revision-history';
import InvoiceSendHistory from './invoice-send-history';
import BillingProfileForm from './billing-profile';
import ProjectData from './project-data';
import ProjectEarnings from './project-earnings';
import ProjectAchievements from './project-achievements';
import AnalyticsPreference from './analytics-preference';
import { cleanAchievements, cleanFigures, parseAchievements, parseFigures } from '@/lib/studio-project-data';
import { parseWorkedDays } from '@/lib/studio-project-rollup';
import { missingNumbersLabel } from '@/lib/studio-numbering';
import { analyticsDashboardUrl } from '@/lib/analytics-policy';
import { invoiceLanguage } from '@/lib/studio-invoice-i18n';
import { deletableInvoiceId, dueDateIn30Days, invoiceIssueProblem, invoicePdfFilename, invoiceRectificationProblem, modifiedAfterSendProblem, parisDate, type InvoiceFieldError } from '@/lib/studio-invoice-policy';
import { collectionState, collectionSummary, daysLate, declarableRevenue, potentialRevenue, revenuePeriods, type CollectionState, type RevenuePeriod } from '@/lib/studio-collection';
import { alreadySaved, createTrackingQueue, withPending, type TrackingJob, type TrackingUpdate } from '@/lib/studio-tracking-queue';
import { editableInvoice, newInvoice, newRectifyingInvoice, paymentStatus, type BillingProfile } from '@/lib/studio-profile';
import { displayCents, formatCents, linesForDraft, linesTotal, parseLines, type InvoiceLine } from '@/lib/studio-invoice-lines';
import { AlarmClock, ArrowDownLeft, ArrowUpRight, Hourglass, BriefcaseBusiness, FolderKanban, LayoutDashboard, LogOut, Plus, ShieldCheck, ReceiptText, Search, Users, Wallet, X } from 'lucide-react';

type Kind = 'project' | 'contact' | 'invoice' | 'expense';
/** `base` is the token of the file as last read (never part of `data`). `problem` marks a file to fix in Google Drive. */
type RecordItem = { id: string; kind: Kind; data: Record<string, string>; updated_at: string; created_at?: string; base: string; problem?: string; driveUrl?: string; pdfMissing?: boolean };
type PdfInDrive = { name: string; folder: string; invoiceId?: string | null };
type PendingPdf = { record: RecordItem; blob: Blob; message: string };
type TrackingFailure = { job: TrackingJob; reason: string };
const noJobs: TrackingJob[] = [];
type FormError = InvoiceFieldError & { reload?: boolean };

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

type EditorInput = { kind: Kind; id?: string; data: Record<string, string>; base?: string };
type Editor = EditorInput & { initialData: Record<string, string>; customDueDate?: string };
type ProjectTab = 'sheet' | 'gains' | 'achievements' | 'notes';
const projectTabs: { key: ProjectTab; label: string }[] = [{ key: 'sheet', label: 'Fiche' }, { key: 'gains', label: 'Gains' }, { key: 'achievements', label: 'Réalisations' }, { key: 'notes', label: 'Notes' }];
type Section = 'overview' | 'backup' | Kind;
type Field = { key: string; label: string; type?: string; options?: string[]; placeholder?: string };
const sections: { key: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Vue d’ensemble', icon: LayoutDashboard }, { key: 'project', label: 'Projets', icon: FolderKanban }, { key: 'contact', label: 'Contacts', icon: Users }, { key: 'invoice', label: 'Facturation', icon: ReceiptText }, { key: 'expense', label: 'Dépenses', icon: Wallet }, { key: 'backup', label: 'Sauvegardes', icon: ShieldCheck },
];
const forms: Record<Kind, { singular: string; intro: string; fields: Field[] }> = {
  project: { singular: 'projet', intro: 'Rassemble tes activités, leur place dans ton travail et leur prochaine étape.', fields: [
    { key: 'name', label: 'Nom du projet' }, { key: 'category', label: 'Type', options: ['Produit personnel', 'Mission client', 'Outil interne', 'Réalisation', 'Autre'] }, { key: 'status', label: 'Situation', options: ['À préciser', 'En cours', 'En pause', 'Terminé'] }, { key: 'priority', label: 'Priorité', options: ['À définir', 'Haute', 'Normale', 'Basse'] }, { key: 'next', label: 'Prochaine action' }, { key: 'url', label: 'Lien', type: 'url', placeholder: 'https://…' },
  ] },
  contact: { singular: 'contact', intro: 'Suis tes échanges et garde une prochaine action pour chaque relation.', fields: [
    { key: 'name', label: 'Nom' }, { key: 'company', label: 'Organisation' }, { key: 'email', label: 'Email', type: 'email' }, { key: 'phone', label: 'Téléphone', type: 'tel' }, { key: 'status', label: 'Relation', options: ['À qualifier', 'Prospect', 'Échange en cours', 'Client', 'Partenaire', 'Sans suite'] }, { key: 'next', label: 'Prochaine action' }, { key: 'notes', label: 'Notes', type: 'textarea' },
    { key: 'legalName', label: 'Raison sociale' }, { key: 'billingEmail', label: 'E-mail de facturation', type: 'email' }, { key: 'siren', label: 'SIREN' }, { key: 'siret', label: 'SIRET' }, { key: 'vatNumber', label: 'Numéro de TVA intracommunautaire' }, { key: 'registeredAddress', label: 'Adresse du siège', type: 'textarea' }, { key: 'billingAddress', label: 'Adresse de facturation', type: 'textarea' }, { key: 'driveFolder', label: 'Dossier Google Drive du client (sous Factures)' }, { key: 'billingWarning', label: 'Point à vérifier pour la facturation', type: 'textarea' },
  ] },
  invoice: { singular: 'facture', intro: 'Crée tes factures et suis leur paiement et leur déclaration.', fields: [] },
  expense: { singular: 'dépense', intro: 'Note les dépenses professionnelles pour garder une vue de trésorerie.', fields: [
    { key: 'name', label: 'Libellé' }, { key: 'category', label: 'Catégorie', options: ['Logiciel', 'Hébergement', 'Matériel', 'Déplacement', 'Prestataire', 'Autre'] }, { key: 'amount', label: 'Montant en euros', type: 'text', placeholder: 'Ex. 29,90' }, { key: 'date', label: 'Date', type: 'date' }, { key: 'status', label: 'Suivi', options: ['À payer', 'Payé'] }, { key: 'notes', label: 'Notes', type: 'textarea' },
  ] },
};
const money = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n / 100);
const cents = (v?: string) => { const [whole, fraction = ''] = (v || '0').replace(',', '.').split('.'); return Number(whole || 0) * 100 + Number((fraction + '00').slice(0, 2)); };
const sum = (items: RecordItem[]) => items.reduce((total, item) => total + cents(item.data.amount), 0);
type InvoiceFilter = 'all' | 'unsent' | 'due' | 'late' | 'paid' | 'fictive';
const invoiceFilters: { key: InvoiceFilter; label: string; states?: CollectionState[] }[] = [
  { key: 'all', label: 'Toutes' }, { key: 'unsent', label: 'Non envoyées', states: ['unsent'] }, { key: 'due', label: 'À encaisser', states: ['due', 'late'] }, { key: 'late', label: 'En retard', states: ['late'] },
  { key: 'paid', label: 'Payées', states: ['paid'] }, { key: 'fictive', label: 'Non déclarées', states: ['fictive'] },
];
async function buildInvoicePdf(data: Record<string, string>): Promise<Blob> {
  if (data.vat && Number(data.vat.replace(',', '.')) !== 0) throw new Error('Cette facture ancienne contient de la TVA et ne peut pas être exportée avec ce modèle.');
  if (linesTotal(linesForDraft(data)) === null) throw new Error('Vérifie les prestations enregistrées avant d’exporter le PDF.');
  const [{ createInvoicePdf }, font] = await Promise.all([
    import('@/lib/studio-invoice-pdf'),
    fetch('/fonts/noto-sans-regular.ttf').then(response => { if (!response.ok) throw new Error('Police indisponible'); return response.arrayBuffer(); }),
  ]);
  return new Blob([createInvoicePdf(data, new Uint8Array(font))], { type: 'application/pdf' });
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
const shortDate = (value: string) => value.split('-').reverse().join('/');
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

export default function Studio({ initiallyAuthenticated, devLogin, loginError }: { initiallyAuthenticated: boolean; devLogin: boolean; loginError?: string }) {
  const [auth, setAuth] = useState(initiallyAuthenticated);
  const [invoiceLimit, setInvoiceLimit] = useState(5);
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilter>('all');
  const [revenuePeriod, setRevenuePeriod] = useState<RevenuePeriod>('quarter');
  const [profile, setProfile] = useState<BillingProfile | null>(null); const [profileBase, setProfileBase] = useState('');
  const [missing, setMissing] = useState<string[]>([]); const [nextNumber, setNextNumber] = useState<string | null>(null);
  const [drivePdfs, setDrivePdfs] = useState<PdfInDrive[]>([]); const [drivePdfsError, setDrivePdfsError] = useState('');
  const [pendingPdf, setPendingPdf] = useState<PendingPdf | null>(null); const [pdfUploading, setPdfUploading] = useState(false);
  // `stored` is what Google Drive holds; `records` adds the payment changes still being saved.
  const [stored, setStored] = useState<RecordItem[]>([]); const storedRef = useRef<RecordItem[]>([]);
  const [tracking] = useState(() => createTrackingQueue());
  const pendingJobs = useSyncExternalStore(tracking.subscribe, tracking.pending, () => noJobs);
  const records = useMemo(() => withPending(stored, pendingJobs), [stored, pendingJobs]);
  const [failures, setFailures] = useState<TrackingFailure[]>([]);
  const refreshing = useRef<Promise<unknown> | null>(null);
  /** When each record was last replaced by the answer to a write: an older reading of the list must not undo it. */
  const replacedAt = useRef(new Map<string, number>()); const clock = useRef(0);
  /** Invoices whose change was refused because the session ended: named on the sign-in screen. */
  const [lost, setLost] = useState<string[]>([]);
  const [section, setSection] = useState<Section>('overview');
  const [loading, setLoading] = useState(initiallyAuthenticated); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [backupNotice, setBackupNotice] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Editor | null>(null);
  const [projectTab, setProjectTab] = useState<ProjectTab>('sheet');
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmUnpaid, setConfirmUnpaid] = useState(false);
  const [formError, setFormError] = useState<FormError | null>(null);
  const [createdInvoice, setCreatedInvoice] = useState<RecordItem | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const createdRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const closeTrigger = useRef<HTMLElement | null>(null);
  const saving = useRef(false);
  // The PDF generated for the last issued or edited invoice: the same file is downloaded and sent to Google Drive.
  const pdfBlob = useRef<{ id: string; blob: Blob } | null>(null);
  const dialogOpen = !!editing;
  // A created invoice stays editable until it is marked as sent.
  const editableInvoiceOpen = editing?.kind === 'invoice' && !!editing.data.issuedAt && editing.initialData.unsent === 'yes';
  const startingCorrection = editing?.kind === 'invoice' && !editing.data.issuedAt && !!editing.data.replacesInvoiceId;
  const dirty = !!editing && Object.keys(editing.data).some(key =>
    (editing.data[key] || '') !== (editing.initialData[key] || ''));

  function openEditor(editor: EditorInput) {
    if (!editing) trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setConfirmClose(false);
    setConfirmUnpaid(false);
    setFormError(null);
    setProjectTab('sheet');
    setEditing({ ...editor, initialData: editor.data });
    if (editing) requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      dialog.scrollTop = 0;
      const start = dialog.querySelector<HTMLElement>('[data-invoice-start]') || dialog.querySelector<HTMLElement>('.studio-modal-close');
      start?.focus({ preventScroll: true });
    });
  }

  function viewInvoice(item: RecordItem) {
    openEditor({ kind: 'invoice', id: item.id, base: item.base, data: editableInvoice(item.data, profile) });
  }

  const discardEditor = useCallback(() => {
    setConfirmClose(false);
    setConfirmUnpaid(false);
    setFormError(null);
    setEditing(null);
  }, []);

  const keepEditing = useCallback(() => {
    setConfirmClose(false);
    requestAnimationFrame(() => closeTrigger.current?.focus());
  }, []);

  const closeEditor = useCallback(() => {
    if (saving.current) return;
    if (confirmClose) {
      keepEditing();
    } else if (dirty) {
      closeTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setConfirmClose(true);
    } else {
      discardEditor();
    }
  }, [confirmClose, dirty, discardEditor, keepEditing]);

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
        closeEditor();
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
  }, [dialogOpen, closeEditor]);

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
    if (!formError || busy || confirmClose) return;
    const dialog = dialogRef.current;
    const control = formError.field && dialog?.querySelector<HTMLElement>(
      `[data-invoice-field="${CSS.escape(formError.field)}"]`,
    );
    const target = control || dialog?.querySelector<HTMLElement>('.studio-form-error');
    if (target) {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center' });
    }
  }, [formError, busy, confirmClose]);

  useEffect(() => {
    if (createdInvoice) createdRef.current?.focus({ preventScroll: true });
  }, [createdInvoice]);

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
      const list = (data.records as RecordItem[]).map(item => (replacedAt.current.get(item.id) || 0) > startedAt
        ? storedRef.current.find(current => current.id === item.id) || item : item);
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
    setBusy(true); setError(''); setLost([]);
    try { const response = await fetch('/api/studio/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || 'Connexion impossible.'); setLoading(true); setAuth(true); }
    catch (e) { setError(e instanceof Error ? e.message : 'Connexion impossible.'); } finally { setBusy(false); }
  }
  // Closing the tab now would lose the changes that were not sent yet.
  const unsaved = pendingJobs.length > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);
  async function logout() { if (unsaved && !window.confirm('Des paiements sont encore en cours d’enregistrement. Te déconnecter maintenant ?')) return; tracking.cancelWaiting(); setFailures([]); await fetch('/api/studio/session', { method: 'DELETE' }); setAuth(false); setRecords(() => []); setProfile(null); setEditing(null); setCreatedInvoice(null); setPendingPdf(null); pdfBlob.current = null; setFormError(null); }
  /** Sends the PDF of an invoice to Google Drive. A failure never hides the invoice: it leaves a retry button. */
  async function publishPdf(record: RecordItem, known?: Blob) {
    if (record.data.historical === 'yes') return;
    let blob = known;
    setPdfUploading(true);
    try {
      if (!blob) blob = await buildInvoicePdf(record.data);
      pdfBlob.current = { id: record.id, blob };
      const response = await fetch(`/api/studio/invoice-pdf?id=${encodeURIComponent(record.id)}`, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: blob });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) setAuth(false);
        throw new Error(result.error || 'Le PDF n’a pas pu être envoyé vers Google Drive.');
      }
      const update = (item: RecordItem) => item.id === record.id ? { ...item, data: result.record?.data ?? item.data, base: result.base, pdfMissing: result.record?.pdfMissing } : item;
      replacedAt.current.set(record.id, ++clock.current);
      setRecords(current => current.map(update));
      setCreatedInvoice(current => current ? update(current) : current);
      setPendingPdf(null);
      void loadPdfs();
    } catch (e) {
      if (!blob) pdfBlob.current = null;
      setPendingPdf({ record, blob: blob as Blob, message: e instanceof Error ? e.message : 'Le PDF n’a pas pu être envoyé vers Google Drive.' });
    } finally { setPdfUploading(false); }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || saving.current || confirmClose) return;
    const isInvoice = editing.kind === 'invoice';
    const issuing = isInvoice && !editing.data.issuedAt;
    const editingUnsent = isInvoice && !issuing && editing.initialData.unsent === 'yes';
    const historical = editing.data.historical === 'yes';
    setFormError(null);

    if (startingCorrection && !confirmUnpaid) {
      setFormError({ field: '', message: 'Confirme que tu n’as reçu aucun règlement pour la facture d’origine.' });
      return;
    }

    if (editing.kind === 'project') {
      // Only the open tab is in the page, so the browser cannot check the other one.
      if (!editing.data.name?.trim()) {
        setProjectTab('sheet');
        setFormError({ field: '', message: 'Renseigne le nom du projet.' });
        return;
      }
      if (cleanFigures(editing.data.figures) === null) {
        setProjectTab('gains');
        setFormError({ field: '', message: 'Complète chaque chiffre de l’onglet Gains : ce qui est mesuré et une valeur, par exemple 1 500 ou 12,5.' });
        return;
      }
      if (editing.data.workedDays?.trim() && parseWorkedDays(editing.data.workedDays) === null) {
        setProjectTab('gains');
        setFormError({ field: '', message: 'Le temps retenu doit être un nombre de jours, par exemple 12 ou 12,5.' });
        return;
      }
      if (cleanAchievements(editing.data.achievements) === null) {
        setProjectTab('achievements');
        setFormError({ field: '', message: 'Complète chaque réalisation de l’onglet Réalisations : une date et un texte.' });
        return;
      }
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

    let data = editing.data;
    if (isInvoice && !issuing && !editingUnsent) {
      data = { name: editing.data.name };
      for (const key of ['status', 'paidAt', 'paymentUnconfirmed', 'declared', 'language', 'projectId']) {
        if (editing.data[key] !== editing.initialData[key]) data[key] = editing.data[key];
      }
    }

    saving.current = true;
    setBusy(true);
    try {
      const response = await fetch('/api/studio/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editing.id, base: editing.base, kind: editing.kind, data, issue: isInvoice, ...(editingUnsent ? { update: 'edit' } : {}), ...(startingCorrection ? { confirmUnpaid } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 401) { setError(result.error || 'Session expirée. Reconnecte-toi.'); setAuth(false); return; }
        // 409 without a field: the file changed in Google Drive since it was read. What was typed stays in the form.
        setFormError({ field: ['replacesInvoiceId', 'confirmUnpaid'].includes(result.field) ? '' : result.field || '', message: result.error || 'Enregistrement impossible.', reload: response.status === 409 && !result.field && !!editing.id });
        return;
      }
      setEditing(null);
      const saved: RecordItem | undefined = isInvoice && !historical && (issuing || editingUnsent) ? result.record : undefined;
      if (issuing && result.record) {
        const record: RecordItem = result.record;
        setRecords(current => [record, ...current.filter(item => item.id !== record.id)]);
        setCreatedInvoice(record);
        setQuery('');
        setInvoiceLimit(5);
      }
      await load();
      if (saved) void publishPdf(saved);
    } catch {
      setFormError({ field: '', message: 'Enregistrement impossible. Réessaie.' });
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  /** Shows the change at once and saves it in the background, so that several invoices can be handled in a row. */
  function updateInvoiceTracking(item: RecordItem, update: TrackingUpdate, value: string) {
    if (busy || !item.data.issuedAt) return;
    if (update === 'payment' && item.data.unsent === 'yes'
      && !window.confirm(`Marquer ${item.data.invoiceNumber || item.data.name} comme envoyée ? Elle ne pourra plus être modifiée.`)) return;
    const changes: Record<string, string> = update === 'payment'
      ? { status: value, paymentUnconfirmed: '', paidAt: value === 'Payé' ? item.data.paidAt || parisDate() : '', unsent: '', sentAt: item.data.unsent === 'yes' ? parisDate() : item.data.sentAt || '' }
      : { declared: value };
    queueTracking({ id: item.id, update, value, changes, label: invoiceLabel(item, storedRef.current) });
  }

  function dismissFailure(job: TrackingJob) {
    setFailures(current => current.filter(failure => failure.job.id !== job.id || failure.job.update !== job.update));
  }
  function queueTracking(job: TrackingJob) {
    dismissFailure(job);
    tracking.add(job, saveTracking);
  }

  async function saveTracking(job: TrackingJob) {
    // After a failure the list is read again first: the next change needs the current token of its file.
    await refreshing.current;
    const item = storedRef.current.find(record => record.id === job.id);
    let reason = 'Cette facture n’est plus dans Google Drive.';
    if (item) {
      try {
        const response = await fetch('/api/studio/records', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: job.id, base: item.base, kind: 'invoice', update: job.update, data: { name: item.data.name, ...(job.update === 'payment' ? { status: job.value } : { declared: job.value }) } }),
          signal: AbortSignal.timeout(60_000),
        });
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.record) {
          replacedAt.current.set(job.id, ++clock.current);
          setRecords(current => current.map(record => record.id === job.id ? result.record : record));
          return;
        }
        if (response.status === 401) {
          // Several changes are refused at the same moment: the message names them all.
          const labels = [job, ...tracking.cancelWaiting()].map(entry => entry.label);
          setLost(current => [...new Set([...current, ...labels])]);
          setFailures([]);
          setError('Session expirée. Reconnecte-toi.');
          setAuth(false);
          return;
        }
        // The list is read again just below, so there is nothing left to reload by hand.
        reason = String(result.error || 'Google Drive n’a pas répondu.').replace(/ Recharge\.$/, ' La liste vient d’être relue.');
      } catch { reason = 'La connexion a été coupée.'; }
    }
    refreshing.current ||= load().finally(() => { refreshing.current = null; });
    await refreshing.current;
    // The write may have gone through even though its answer was lost.
    if (alreadySaved(storedRef.current.find(record => record.id === job.id)?.data, job)) return;
    setFailures(current => [...current.filter(failure => failure.job.id !== job.id || failure.job.update !== job.update), { job, reason }]);
  }

  async function recordInvoiceSend(sentOn: string) {
    if (!editing?.id || editing.kind !== 'invoice' || dirty || saving.current || busy) return false;
    setFormError(null);
    saving.current = true;
    setBusy(true);
    try {
      const response = await fetch('/api/studio/records', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editing.id, base: editing.base, kind: 'invoice', update: 'send', sentOn, data: { name: editing.data.name } }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 401) setAuth(false);
        setFormError({ field: result.field || '', message: result.error || 'Envoi non enregistré. Réessaie.', reload: response.status === 409 && !result.field });
        return false;
      }
      let record: RecordItem = result.record;
      setRecords(current => current.map(item => item.id === record.id ? record : item));
      // The record sent back carries the new token; the list is read again so it is never stale.
      const list = await load();
      record = list?.find(item => item.id === record.id) || record;
      setEditing(current => current?.id === record.id ? { ...current, data: record.data, initialData: record.data, base: record.base } : current);
      if (createdInvoice?.id === record.id) setCreatedInvoice(record);
      return true;
    } catch (e) {
      setFormError({ field: '', message: e instanceof Error ? e.message : 'Envoi non enregistré. Réessaie.' });
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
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

  async function remove(item: RecordItem) {
    if (!window.confirm(item.data.issuedAt
      ? `Supprimer la facture ${item.data.invoiceNumber} ? Fais-le seulement si tu ne l’as jamais envoyée. Le numéro ${item.data.invoiceNumber} sera réutilisé pour la prochaine facture. Le fichier de la facture et son PDF iront dans la corbeille de Google Drive.`
      : `Supprimer « ${item.data.name} » ? Le fichier ira dans la corbeille de Google Drive.`)) return; setBusy(true); setError('');
    try { const response = await fetch('/api/studio/records', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.id, base: item.base }) }); const data = await response.json(); if (!response.ok) { if (response.status === 401) setAuth(false); throw new Error(data.error); } await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Suppression impossible.'); } finally { setBusy(false); }
  }
  async function exportBackup() {
    setBusy(true); setError(''); setBackupNotice('');
    try {
      const response = await fetch('/api/studio/backup', { cache: 'no-store' });
      if (!response.ok) { const body = await response.json(); throw new Error(body.error); }
      const blob = await response.blob(); const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `studio-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupNotice('Téléchargement lancé. Conserve ce fichier confidentiel dans un endroit sûr. Il ne contient pas les PDF des factures, qui restent dans Google Drive, ni les fiches illisibles.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Sauvegarde impossible.'); } finally { setBusy(false); }
  }
  async function importBackup(file: File | undefined) {
    if (!file) return;
    if (file.size > 4_000_000) { setError('Le fichier dépasse la taille autorisée de 4 Mo.'); return; }
    if (!window.confirm('Importer cette sauvegarde ? Les éléments existants ne seront pas écrasés.')) return;
    setBusy(true); setError(''); setBackupNotice('');
    try {
      const response = await fetch('/api/studio/backup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await file.text() });
      const result = await response.json(); if (!response.ok) throw new Error(result.error);
      await load(); setBackupNotice(`${result.inserted} élément(s) importé(s), ${result.skipped} déjà présent(s) conservé(s).`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Restauration impossible.'); } finally { setBusy(false); }
  }
  /** After a conflict: read Google Drive again and keep the fields the user changed on top of the fresh version. */
  async function reloadEditor() {
    if (!editing?.id || saving.current) return;
    setBusy(true);
    const list = await load();
    setBusy(false);
    const fresh = list?.find(item => item.id === editing.id);
    if (!list) { setFormError({ field: '', message: 'Rechargement impossible. Réessaie.', reload: true }); return; }
    if (!fresh) { setFormError({ field: '', message: 'Ce fichier n’existe plus dans Google Drive.' }); return; }
    if (fresh.problem) { setEditing(null); setFormError(null); setError(`${fresh.problem}. Corrige le fichier dans Google Drive.`); return; }
    setEditing(current => {
      if (!current || current.id !== fresh.id) return current;
      const latest = fresh.kind === 'invoice' ? editableInvoice(fresh.data, profile) : fresh.data;
      const data = { ...latest };
      for (const key of new Set([...Object.keys(current.data), ...Object.keys(current.initialData)])) {
        if ((current.data[key] || '') !== (current.initialData[key] || '')) data[key] = current.data[key] || '';
      }
      return { ...current, data, initialData: latest, base: fresh.base };
    });
    setFormError({ field: '', message: 'Le fichier a été rechargé depuis Google Drive. Tes modifications sont conservées : vérifie-les, puis enregistre à nouveau.' });
  }
  const priorityOrder: Record<string, number> = { Haute: 0, Normale: 1, Basse: 2 };
  const healthy = records.filter(r => !r.problem); const problems = records.filter(r => r.problem);
  const projects = healthy.filter(r => r.kind === 'project').sort((a, b) => (priorityOrder[a.data.priority] ?? 3) - (priorityOrder[b.data.priority] ?? 3) || a.id.localeCompare(b.id)); const contacts = healthy.filter(r => r.kind === 'contact'); const invoiceItems = records.filter(r => r.kind === 'invoice');
  function selectInvoiceClient(id: string) {
    setFormError(current => current?.field === 'client' || current?.field === 'clientAddress' ? null : current);
    setEditing(current => {
      if (!current || current.kind !== 'invoice') return current;
      if (!id) return { ...current, data: { ...current.data, clientId: '' } };
      const contact = contacts.find(item => item.id === id);
      return contact ? { ...current, data: copyClientToInvoice(current.data, contact) } : current;
    });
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
          if (current.data.dueDateMode !== '30days') customDueDate = current.data.dueDate;
          if (value === 'custom') data.dueDate = customDueDate ?? current.data.dueDate;
        }
        if ((key === 'issueDate' || key === 'dueDateMode') && data.dueDateMode === '30days') {
          data.dueDate = dueDateIn30Days(data.issueDate);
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
  const periodPotential = potentialRevenue(counted, revenuePeriod, today);
  const replacements = useMemo(() => new Map(records.filter(item => item.kind === 'invoice' && item.data.issuedAt && item.data.replacesInvoiceId)
    .map(item => [item.data.replacesInvoiceId, item])), [records]);
  const successor = editing?.id ? replacements.get(editing.id) : undefined;
  const predecessor = editing?.data.issuedAt && editing.data.replacesInvoiceId
    ? records.find(item => item.id === editing.data.replacesInvoiceId) : undefined;
  const correctionProblem = editing?.kind === 'invoice' && editing.data.issuedAt && editing.initialData.unsent !== 'yes'
    ? invoiceRectificationProblem(editing.initialData) : null;
  const projectFigures = editing?.kind === 'project' ? parseFigures(editing.data.figures)?.length || 0 : 0;
  const projectAchievements = editing?.kind === 'project' ? parseAchievements(editing.data.achievements)?.length || 0 : 0;
  const missingLabel = missingNumbersLabel(missing);
  const savingIds = new Set(pendingJobs.map(job => job.id));
  const orphanPdfs = drivePdfs.filter(pdf => !pdf.invoiceId);
  const settledInvoice = editing?.kind === 'invoice' && (paymentStatus(editing.initialData.status) === 'Payé' || !!editing.initialData.paidAt);
  const matched = useMemo(() => {
    const states = section === 'invoice' ? invoiceFilters.find(filter => filter.key === invoiceFilter)?.states : undefined;
    const filtered = records.filter(r => r.kind === section
      && (!states || (!r.problem && !replacements.has(r.id) && states.includes(collectionState(r.data, parisDate()) as CollectionState)))
      && Object.values(r.data).some(v => v.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'))));
    if (section === 'invoice') filtered.sort((a,b) => (b.data.issueDate || b.data.date || '').localeCompare(a.data.issueDate || a.data.date || '') || (b.data.invoiceNumber || '').localeCompare(a.data.invoiceNumber || '', 'fr', { numeric: true }) || a.id.localeCompare(b.id));
    return filtered;
  }, [records, section, query, invoiceFilter, replacements]);
  const visible = section === 'invoice' ? matched.slice(0, invoiceLimit) : matched;
  function navigate(next: Section, filter: InvoiceFilter = 'all') { setCreatedInvoice(null); setSection(next); setQuery(''); setInvoiceLimit(5); setInvoiceFilter(filter); setError(''); setBackupNotice(''); }
  if (!auth) return <main id="main-content" className="studio-login"><div className="studio-login-card"><div className="studio-mark">w<span>.</span></div><p className="studio-eyebrow">ESPACE PRIVÉ</p><h1>Bienvenue dans ton studio.</h1><p>Retrouve tes projets et ton activité au même endroit.</p><div className="studio-login-actions">{devLogin ? <button type="button" className="studio-primary" disabled={busy} onClick={() => void openLocal()}>{busy ? 'Ouverture…' : 'Ouvrir en local'}</button> : <a className="studio-primary" href="/api/studio/auth/login">Se connecter avec Google</a>}{(error || loginError) && <p className="studio-error" role="alert">{error || (loginError && (loginMessages[loginError] || loginError))}{error && lost.length > 0 && ` Non enregistré : ${lost.join(', ')}.`}</p>}</div><Link href="/">← Retour au portfolio</Link></div></main>;
  const current = sections.find(s => s.key === section)!;
  return <div className="studio-shell"><aside className="studio-sidebar" inert={dialogOpen}><a href="/studio" className="studio-brand"><span className="studio-mark">w<span>.</span></span><span>Studio<small>ESPACE DE TRAVAIL</small></span></a><p className="studio-nav-label">MON ACTIVITÉ</p><nav aria-label="Navigation du studio">{sections.map(({ key, label, icon: Icon }) => <button key={key} className={section === key ? 'active' : ''} onClick={() => navigate(key)} aria-current={section === key ? 'page' : undefined}><Icon size={18} strokeWidth={1.7} />{label}</button>)}</nav><div className="studio-sidebar-bottom"><span className="studio-avatar">W</span><span>Wael Chatoui<small>Espace personnel</small></span><button aria-label="Se déconnecter" onClick={logout}><LogOut size={17}/></button></div></aside>
    <main id="main-content" className="studio-main" inert={dialogOpen}><header className="studio-topbar"><span>ESPACE PERSONNEL <span className="studio-slash">/</span> <strong>{current.label}</strong></span><div className="studio-topbar-actions"><Link href="/">Voir le portfolio <ArrowUpRight size={15}/></Link><button onClick={logout} className="studio-mobile-logout" aria-label="Se déconnecter"><LogOut size={17}/></button></div></header><div className="studio-content"><div className="studio-heading"><div><p className="studio-eyebrow">TON ESPACE DE TRAVAIL</p><h1>{section === 'overview' ? 'Bonjour Wael,' : current.label}</h1><p>{section === 'overview' ? 'Une vue claire sur tes projets et ton activité.' : section === 'backup' ? 'Garde une copie de tes données et récupère les éléments manquants.' : forms[section].intro}</p></div>{section !== 'overview' && section !== 'backup' && <button className="studio-primary" disabled={loading || busy} onClick={() => openEditor({ kind: section, data: section === 'invoice' ? newInvoice(profile) : {} })}><Plus size={17}/> Ajouter {section === 'invoice' ? 'une facture' : section === 'expense' ? 'une dépense' : `un ${forms[section].singular}`}</button>}</div>
    {section === 'invoice' && !loading && <button className="studio-import-invoice" disabled={busy} onClick={()=>openEditor({kind:'invoice',data:{...newInvoice(profile),historical:'yes',issueDate:'',dueDate:'',dueDateMode:'custom',invoiceNumber:'',paymentUnconfirmed:'yes'}})}>Importer une facture existante</button>}
    {section === 'invoice' && createdInvoice && <div ref={createdRef} tabIndex={-1} className="studio-created-invoice">
      <p role="status"><strong>{createdInvoice.data.invoiceNumber}</strong> {createdInvoice.data.historical === 'yes' ? 'importée' : createdInvoice.data.unsent === 'yes' ? 'créée, à transmettre au client.' : 'marquée comme envoyée.'}{createdInvoice.data.pdfFileId && ' PDF enregistré dans Google Drive.'}</p>
      <button type="button" disabled={pdfBusy} onClick={() => void exportInvoice(createdInvoice.id, records.find(item => item.id === createdInvoice.id)?.data || createdInvoice.data)}>
        {pdfBusy ? 'Préparation du PDF…' : 'Télécharger le PDF'}
      </button>
      <button type="button" aria-label="Fermer la confirmation" onClick={() => setCreatedInvoice(null)}><X size={17}/></button>
    </div>}
    {error && !editing && <div className="studio-notice error" role="alert">{error} <button onClick={() => void load()}>Recharger</button></div>}{pendingPdf && <div className="studio-notice error" role="alert">{pendingPdf.record.data.invoiceNumber ? `La facture ${pendingPdf.record.data.invoiceNumber} est créée` : 'La facture est créée'}, mais son PDF n’est pas encore dans Google Drive. {pendingPdf.message} <button disabled={pdfUploading} onClick={() => void publishPdf(pendingPdf.record, pendingPdf.blob)}>{pdfUploading ? 'Envoi…' : 'Réessayer l’envoi vers Google Drive'}</button></div>}
    {loading ? <div className="studio-empty">Chargement de ton espace…</div> : error && records.length === 0 ? <div className="studio-empty">Les données ne sont pas disponibles.</div> : section === 'overview' ? <>{missingLabel && <div className="studio-notice" role="status">{missingLabel}</div>}{problems.length > 0 && <div className="studio-notice error" role="status">{plural(problems.length, 'fichier')} à corriger dans Google Drive, {problems.length > 1 ? 'signalés dans leur section et absents des totaux' : 'signalé dans sa section et absent des totaux'}. Une facture modifiée après son envoi reste comptée. L’historique du fichier dans Google Drive garde la version précédente.</div>}<div className="studio-stats"><div><span>Projets recensés</span><strong>{projects.length}</strong><small><FolderKanban size={14}/> Ton inventaire</small></div><div><span>Contacts</span><strong>{contacts.length}</strong><small><Users size={14}/> Relations suivies</small></div><button type="button" onClick={() => navigate('invoice', 'due')}><span>À encaisser</span><strong>{money(collection.toCollect)}</strong><small><Hourglass size={14}/> {collection.toCollectCount ? plural(collection.toCollectCount, 'facture envoyée') : 'Rien en attente'}{collection.unsentCount > 0 && ` · ${collection.unsentCount} non envoyée${collection.unsentCount > 1 ? 's' : ''}`}</small></button><button type="button" className={collection.lateCount ? 'studio-stat-alert' : ''} onClick={() => navigate('invoice', 'late')}><span>En retard</span><strong>{money(collection.late)}</strong><small><AlarmClock size={14}/> {collection.lateCount ? `${plural(collection.lateCount, 'facture')} à relancer` : 'Aucun retard'}</small></button><div><span>Dépenses payées</span><strong>{money(sum(expenses))}</strong><small><ArrowUpRight size={14}/> Saisies manuelles</small></div></div><section className="studio-panel studio-revenue" aria-labelledby="studio-revenue-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">URSSAF</p><h2 id="studio-revenue-title">Chiffre d’affaires à déclarer</h2></div><label><span className="sr-only">Période du chiffre d’affaires</span><select value={revenuePeriod} onChange={event => setRevenuePeriod(event.target.value as RevenuePeriod)}>{revenuePeriods.map(period => <option key={period.key} value={period.key}>{period.label}</option>)}</select></label></div><div className="studio-revenue-body"><strong>{money(periodRevenue.total)}</strong><p>{periodRevenue.count ? `${plural(periodRevenue.count, 'facture')} encaissée${periodRevenue.count > 1 ? 's' : ''}` : 'Aucun encaissement'} du {shortDate(periodRevenue.from)} au {shortDate(periodRevenue.to)}, sur les factures cochées « Déclaré ».</p>{periodRevenue.withoutPaymentDate > 0 && <p className="studio-revenue-warning">{plural(periodRevenue.withoutPaymentDate, 'facture')} sans date d’encaissement : la date de facture est utilisée. Renseigne la date dans la fiche pour un montant exact.</p>}{collection.unconfirmedCount > 0 && <p className="studio-revenue-warning">{plural(collection.unconfirmedCount, 'facture importée')} avec un paiement à confirmer, non comptée{collection.unconfirmedCount > 1 ? 's' : ''}.</p>}<div className="studio-revenue-potential"><span>Si toutes les factures de la période étaient payées</span><strong>{money(periodPotential.total)}</strong><small>{periodPotential.count ? `${plural(periodPotential.count, 'facture')} émise${periodPotential.count > 1 ? 's' : ''} sur la période, déclarées ou non` : 'Aucune facture émise sur la période'}{periodPotential.undeclaredCount > 0 && `, dont ${money(periodPotential.undeclared)} sur ${plural(periodPotential.undeclaredCount, 'facture')} non déclarée${periodPotential.undeclaredCount > 1 ? 's' : ''}`}. Datées par la date de facture.</small></div><p className="studio-revenue-total"><ArrowDownLeft size={14}/> Encaissé au total sur les factures déclarées : {money(revenue.declared)}</p></div></section><section className="studio-panel studio-visits" aria-labelledby="studio-visits-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">TON PORTFOLIO</p><h2 id="studio-visits-title">Visites du site</h2></div><a className="studio-visits-link" href={analyticsDashboardUrl} target="_blank" rel="noreferrer">Ouvrir les statistiques ↗</a></div><div className="studio-visits-body"><AnalyticsPreference/></div></section><div className="studio-overview-grid"><section className="studio-panel"><div className="studio-panel-head"><div><p className="studio-eyebrow">À GARDER EN VUE</p><h2>Tes projets</h2></div><button onClick={() => navigate('project')}>Tout voir →</button></div>{projects.length ? <div className="studio-project-list">{projects.slice(0, 6).map(p => <button className="studio-project-row" key={p.id} onClick={() => openEditor({ kind: 'project', id: p.id, base: p.base, data: p.data })}><span className="studio-project-icon"><BriefcaseBusiness size={17}/></span><span><strong>{p.data.name}</strong><small>{p.data.next || p.data.category || 'Prochaine action à préciser'}</small></span><span className="studio-tag">{p.data.priority || 'À définir'}</span></button>)}</div> : <div className="studio-empty">Ajoute ton premier projet pour commencer.</div>}</section><section className="studio-panel studio-side-panel"><p className="studio-eyebrow">TON ACTIVITÉ</p><h2>La suite, simplement.</h2><p>Choisis les projets qui comptent, note tes prochaines actions et garde le fil de tes échanges.</p><button onClick={() => navigate('project')}>Organiser mes projets →</button><div className="studio-divider"/><h3>Suivi financier</h3><p>Les montants affichés proviennent de tes saisies. Le suivi des paiements est manuel.</p><button onClick={() => navigate('invoice')}>Voir la facturation →</button></section></div></> : section === 'backup' ? <div className="studio-panel studio-backup"><p className="studio-eyebrow">TES DONNÉES</p><h2>Une copie à conserver chez toi</h2><p>Télécharge régulièrement une copie de tes projets, contacts, factures et dépenses. Le fichier contient des informations privées : conserve-le dans un espace protégé. Tes fiches existent aussi comme fichiers dans ton Google Drive, qui garde leurs versions précédentes.</p><button className="studio-primary" disabled={busy} onClick={() => void exportBackup()}>Télécharger la sauvegarde</button><div className="studio-divider"/><h2>Importer une sauvegarde</h2><p>Les éléments absents seront ajoutés. Les éléments déjà présents ne seront ni modifiés ni remplacés.</p><label className="studio-file-label">Choisir un fichier JSON<input type="file" accept="application/json,.json" disabled={busy} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void importBackup(file); }}/></label>{backupNotice && <p className="studio-backup-notice" role="status">{backupNotice}</p>}</div> : <><div className="studio-section-bar"><div>{section === 'invoice' ? <><strong>{visible.length}</strong> sur <strong>{matched.length}</strong> factures</> : <><strong>{visible.length}</strong> {visible.length === 1 ? 'élément' : 'éléments'}</>}</div><label className="studio-search"><Search size={17}/><span className="sr-only">Rechercher</span><input value={query} onChange={e => {setQuery(e.target.value); setInvoiceLimit(5);}} placeholder="Rechercher…" /></label></div>{section === 'invoice' && <div className="studio-invoice-filters" role="group" aria-label="Filtrer les factures">{invoiceFilters.map(filter => <button key={filter.key} type="button" aria-pressed={invoiceFilter === filter.key} onClick={() => { setInvoiceFilter(filter.key); setInvoiceLimit(5); }}>{filter.label}{filter.key === 'unsent' && collection.unsentCount > 0 && <span>{collection.unsentCount}</span>}{filter.key === 'due' && collection.toCollectCount > 0 && <span>{collection.toCollectCount}</span>}{filter.key === 'late' && collection.lateCount > 0 && <span>{collection.lateCount}</span>}</button>)}</div>}{section === 'invoice' && <>{missingLabel && <div className="studio-notice" role="status">{missingLabel}</div>}<div className="studio-notice">Pour corriger une facture déjà envoyée et impayée, ouvre-la et choisis « Créer une rectificative ».</div><BillingProfileForm key={profile?.invoiceSequence || 'unset'} profile={profile} base={profileBase} onSaved={async () => { await load(); }}/>{orphanPdfs.length > 0 && <details className="studio-profile studio-drive-pdfs"><summary>PDF dans Google Drive sans fiche ({orphanPdfs.length})</summary><p>Ces PDF sont dans ton dossier de factures, mais aucune fiche du Studio ne leur correspond.</p><ul>{orphanPdfs.map(pdf => <li key={`${pdf.folder}/${pdf.name}`}><span>{pdf.folder}</span> {pdf.name}</li>)}</ul></details>}{drivePdfsError && <p className="studio-drive-pdfs-error" role="status">{drivePdfsError}</p>}</>}<div className="studio-panel studio-list" id="studio-record-list">{visible.length ? visible.map(item => item.problem ? <div className="studio-list-row studio-problem-row" key={item.id}><div className="studio-list-main"><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : item.kind === 'project' ? <FolderKanban size={17}/> : <ReceiptText size={17}/>}</span><span><strong>{item.kind === 'invoice' ? [item.data.invoiceNumber || 'Numéro à définir', item.data.client].filter(Boolean).join(' ') : item.data.name || 'Fichier à corriger'}</strong><small>À corriger dans Google Drive</small></span></div><div className="studio-problem"><p role="status">{item.problem}</p>{item.driveUrl && <a href={item.driveUrl} target="_blank" rel="noreferrer">Ouvrir dans Google Drive ↗</a>}</div></div> : <div className="studio-list-row" key={item.id}><button className="studio-list-main" disabled={savingIds.has(item.id)} onClick={() => item.kind === 'invoice' ? viewInvoice(item) : openEditor({ kind: item.kind, id: item.id, base: item.base, data: item.data })}><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : item.kind === 'project' ? <FolderKanban size={17}/> : <ReceiptText size={17}/>}</span><span>{item.kind === 'invoice' ? <><strong className="studio-invoice-title"><span>{item.data.invoiceNumber || 'Numéro à définir'}</span>{' '}<span>{item.data.client || 'Client à préciser'}</span></strong><small>{item.data.name}{item.data.replacesInvoiceNumber && ` · Rectifie ${item.data.replacesInvoiceNumber}`}{item.data.issueDate && <> · <time dateTime={item.data.issueDate}>{shortDate(item.data.issueDate)}</time></>}{item.data.issuedAt && !replacements.has(item.id) && item.data.declared === 'yes' && (collectionState(item.data, today) === 'paid' ? item.data.paidAt && <> · payée le <time dateTime={item.data.paidAt}>{shortDate(item.data.paidAt)}</time></> : item.data.dueDate && <> · échéance <time dateTime={item.data.dueDate}>{shortDate(item.data.dueDate)}</time></>)}</small></> : <><strong>{item.data.name}</strong><small>{item.data.next || item.data.client || item.data.company || item.data.category || 'Aucun détail'}</small></>}</span></button><span className="studio-row-amount">{item.data.amount ? money(cents(item.data.amount)) : ''}</span>{item.kind === 'invoice' && item.data.issuedAt && !replacements.has(item.id) && <label className="studio-declaration"><input type="checkbox" checked={item.data.declared === 'yes'} disabled={busy} aria-label={`Déclaré : ${item.data.invoiceNumber || item.data.name}, ${item.data.client || 'client à préciser'}`} onChange={event => updateInvoiceTracking(item, 'declaration', event.target.checked ? 'yes' : '')}/><span>Déclaré</span></label>}{replacements.has(item.id)
      ? <span className="studio-tag">Remplacée par {replacements.get(item.id)?.data.invoiceNumber}</span>
      : item.kind === 'invoice' && item.data.issuedAt
      ? <select className="studio-payment-status" aria-label={`Paiement : ${item.data.invoiceNumber || item.data.name}`}
          value={item.data.unsent === 'yes' ? 'unsent' : item.data.paymentUnconfirmed === 'yes' ? 'unknown' : paymentStatus(item.data.status)}
          disabled={busy} onChange={event => updateInvoiceTracking(item, 'payment', event.target.value)}>
          {item.data.unsent === 'yes' && <option value="unsent" disabled>Non envoyée</option>}
          {item.data.paymentUnconfirmed === 'yes' && <option value="unknown" disabled>Paiement à confirmer</option>}
          <option value="Non payé">{item.data.unsent === 'yes' ? 'Envoyée, non payée' : 'Non payé'}</option><option value="Payé">Payé</option>
        </select>
      : <span className="studio-tag">{item.kind === 'invoice' ? paymentStatus(item.data.status) : item.data.status || 'À préciser'}</span>}
    {item.kind === 'invoice' && !replacements.has(item.id) && collectionState(item.data, today) === 'late' && <span className="studio-tag studio-tag-late">En retard · {plural(daysLate(item.data.dueDate, today), 'jour')}</span>}{item.kind === 'invoice' && item.data.numberConflict === 'yes' && <span className="studio-tag">Numéro en doublon</span>}{item.pdfMissing && <><span className="studio-tag studio-tag-late">PDF absent de Google Drive</span><button type="button" className="studio-secondary" onClick={() => void publishPdf(item)} disabled={busy || pdfUploading || savingIds.has(item.id)}>Envoyer le PDF vers Google Drive</button></>}{(!item.data.issuedAt || item.id === deletableInvoice) && !replacements.has(item.id) && <button className="studio-delete" onClick={() => void remove(item)} disabled={busy || savingIds.has(item.id)} aria-label={`Supprimer ${item.kind === 'invoice' && item.data.invoiceNumber ? `la facture ${item.data.invoiceNumber}` : item.data.name}`}>Supprimer</button>}</div>) : <div className="studio-empty">{query ? 'Aucun résultat pour cette recherche.' : section === 'invoice' && invoiceFilter !== 'all' ? 'Aucune facture dans ce filtre.' : `${section === 'invoice' || section === 'expense' ? 'Aucune' : 'Aucun'} ${forms[section].singular} pour le moment.`}</div>}</div>{section === 'invoice' && visible.length < matched.length && <div className="studio-load-more"><button type="button" aria-controls="studio-record-list" onClick={()=>setInvoiceLimit(n=>n+5)}>Voir plus</button></div>}</>}
    </div></main>
    <div className="studio-toasts">
      <div role="alert">{failures.map(({ job, reason }) => <div className="studio-toast" key={`${job.id}:${job.update}`}>
        <p><strong>{job.label} : {job.update === 'payment' ? 'paiement non enregistré' : 'déclaration non enregistrée'}</strong>{reason}</p>
        <button type="button" disabled={editing?.id === job.id} onClick={() => queueTracking(job)}>Réessayer</button>
        <button type="button" aria-label={`Fermer l’erreur de ${job.label}`} onClick={() => dismissFailure(job)}><X size={17}/></button>
      </div>)}</div>
      <p className="studio-saving" role="status">{unsaved && `${plural(savingIds.size, 'facture')} en cours d’enregistrement…`}</p>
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
            : forms[editing.kind].singular}</h2>
          <button type="button" className="studio-modal-close" aria-label="Fermer" onClick={closeEditor}><X size={20}/></button>
        </div>
        {editing.kind === 'project' && <div className="studio-tabs" role="tablist" aria-label="Contenu du projet">
          {projectTabs.map(({ key, label }) => <button key={key} type="button" role="tab" id={`studio-tab-${key}`} aria-controls="studio-tab-panel"
            aria-selected={projectTab === key} tabIndex={projectTab === key ? 0 : -1} disabled={busy || confirmClose} onClick={() => setProjectTab(key)}
            onKeyDown={event => {
              const at = projectTabs.findIndex(tab => tab.key === key);
              const target = event.key === 'ArrowRight' ? at + 1 : event.key === 'ArrowLeft' ? at - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? projectTabs.length - 1 : null;
              if (target === null) return;
              event.preventDefault();
              const other = projectTabs[(target + projectTabs.length) % projectTabs.length].key;
              setProjectTab(other);
              document.getElementById(`studio-tab-${other}`)?.focus();
            }}>{label}{key === 'gains' && projectFigures > 0 && <span>{projectFigures}</span>}{key === 'achievements' && projectAchievements > 0 && <span>{projectAchievements}</span>}</button>)}
        </div>}
        <form onSubmit={save}>
          <fieldset className="studio-modal-fields" disabled={busy || confirmClose}>
            {editing.kind === 'invoice' && editing.data.issuedAt && <>
              {successor ? <div className="studio-correction-notice">
                <p>Facture remplacée par <strong>{successor.data.invoiceNumber}</strong>{successor.data.unsent === 'yes' ? ', à transmettre au client' : ''}.</p>
                <button type="button" className="studio-secondary" disabled={dirty} onClick={() => viewInvoice(successor)}>Ouvrir la rectificative</button>
              </div> : editing.initialData.unsent !== 'yes' && <div className="studio-correction-notice">
                {correctionProblem ? <p>{settledInvoice ? 'La facture a été réglée. Pour la corriger, il faut établir un avoir.' : correctionProblem}</p> : <>
                  <p>Une erreur sur cette facture ? Le Studio conserve l’original et crée une rectificative avec un nouveau numéro.</p>
                  <button type="button" className="studio-secondary" disabled={dirty} onClick={() => openEditor({
                    kind: 'invoice', data: newRectifyingInvoice(editing.id!, editing.initialData, profile),
                  })}>Créer une rectificative</button>
                </>}
              </div>}
              {predecessor && <button type="button" className="studio-secondary studio-open-original" disabled={dirty} onClick={() => viewInvoice(predecessor)}>
                Ouvrir la facture d’origine {predecessor.data.invoiceNumber}
              </button>}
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
                  editable={editableInvoiceOpen} replaced={!!successor} contacts={contacts} projects={projects} onChange={updateField} onSelectClient={selectInvoiceClient} onLinesChange={updateInvoiceLines} />
              : editing.kind === 'project' && projectTab === 'gains'
              ? <div id="studio-tab-panel" role="tabpanel" aria-labelledby="studio-tab-gains"><ProjectData value={editing.data.figures} onChange={value => updateField('figures', value)}/><ProjectEarnings projectId={editing.id} invoices={invoiceItems} workedDays={editing.data.workedDays || ''} onWorkedDays={value => updateField('workedDays', value)}/></div>
              : editing.kind === 'project' && projectTab === 'achievements'
              ? <div id="studio-tab-panel" role="tabpanel" aria-labelledby="studio-tab-achievements"><ProjectAchievements value={editing.data.achievements} onChange={value => updateField('achievements', value)}/></div>
              : editing.kind === 'project' && projectTab === 'notes'
              ? <div className="studio-form-grid" id="studio-tab-panel" role="tabpanel" aria-labelledby="studio-tab-notes"><label className="wide">Notes<textarea rows={12} value={editing.data.notes || ''} onChange={event => updateField('notes', event.target.value)}/></label></div>
              : <div className="studio-form-grid" {...(editing.kind === 'project' ? { id: 'studio-tab-panel', role: 'tabpanel', 'aria-labelledby': 'studio-tab-sheet' } : {})}>{forms[editing.kind].fields.map(field => <label key={field.key} className={field.type === 'textarea' ? 'wide' : ''}>
                  {field.label}{field.key === 'name' && ' *'}
                  {field.options
                    ? <select value={editing.data[field.key] || ''} onChange={e => updateField(field.key, e.target.value)}>
                        <option value="">Choisir…</option>{field.options.map(o => <option key={o}>{o}</option>)}
                      </select>
                    : field.type === 'textarea'
                      ? <textarea rows={4} value={editing.data[field.key] || ''} onChange={e => updateField(field.key, e.target.value)}/>
                      : <input required={field.key === 'name'} type={field.type || 'text'} placeholder={field.placeholder} value={editing.data[field.key] || ''} onChange={e => updateField(field.key, e.target.value)}/>}
                </label>)}</div>}
          </fieldset>
          {formError && !formError.field && <p className="studio-error studio-form-error" role="alert" tabIndex={-1}>{formError.message}{formError.reload && <> <button type="button" className="studio-secondary" disabled={busy} onClick={() => void reloadEditor()}>Recharger</button></>}</p>}
          <div className={`studio-modal-actions${editing.kind === 'invoice' ? ' studio-invoice-actions' : ''}`}>
            {confirmClose ? <>
              <p className="studio-discard-message" role="alert">Fermer et perdre les modifications de ce formulaire ?</p>
              <button type="button" onClick={discardEditor}>Fermer sans enregistrer</button>
              <button type="button" className="studio-primary studio-keep-editing" onClick={keepEditing}>Continuer la saisie</button>
            </> : <>
            {editing.kind === 'invoice' && (!editing.data.issuedAt || editableInvoiceOpen) && editing.data.historical !== 'yes' && <div className="studio-invoice-action-total">
              <span>Total</span><strong>{displayCents(linesTotal(linesForDraft(editing.data)), invoiceLanguage(editing.data.language))}</strong>
            </div>}
            {editing.kind === 'invoice' && editing.id && editing.data.issuedAt && <button type="button" disabled={pdfBusy}
              onClick={() => void exportInvoice(editing.id!, editing.data, true)}>{pdfBusy ? 'Préparation du PDF…' : 'Exporter en PDF'}</button>}
            <button type="button" disabled={busy} onClick={closeEditor}>{successor ? 'Fermer' : 'Annuler'}</button>
            {!successor && <button type="submit" className="studio-primary" disabled={busy}>
              {busy ? 'Enregistrement…' : editing.kind === 'invoice' && !editing.data.issuedAt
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
