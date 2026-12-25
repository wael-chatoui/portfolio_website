'use client';

import { isDue } from '@/lib/studio-agenda';
import { plural } from '@/lib/studio-plural';
import { todoCount, todoList } from '@/lib/studio-todo';
import { filterProjects, overviewProjects, projectFilters, sortProjects, type ProjectFilter } from '@/lib/studio-project-list';
import { invoiceSearchFields, matchesSearch } from '@/lib/studio-search';
import { parseRoute, routeHash, type InvoiceTarget } from '@/lib/studio-hash';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import Link from 'next/link';
import { revenueTotals } from '@/lib/studio-revenue';
import { invoicePaymentMethod, purchaseRegister, registerYears, revenueRegister } from '@/lib/studio-registers';
import { contactInvoices, expensePeriodTotal, newExpenseProblem, paymentModes, sortExpenses } from '@/lib/studio-expense';
import CreditForm from './credit-form';
import CreditPage from './credit-page';
import InvoicePage from './invoice-page';
import InvoicePaymentForm, { type InvoicePayment } from './invoice-payment-form';
import { buildInvoicePdf, previewData, renderInvoicePdf, saveBlob } from './invoice-files';
import InvoiceSettingsForm from './invoice-settings';
import { invoiceSettings } from '@/lib/studio-invoice-settings';
import ContactInvoices from './contact-invoices';
import InvoiceReminder from './invoice-reminder';
import type { InvoiceTrackingProps } from './invoice-tracking';
import BillingProfileForm from './billing-profile';
import UrssafEstimate from './urssaf-estimate';
import { UrssafDeclarationNote, UrssafGaps } from './urssaf-declaration';
import MissingNumbers from './missing-numbers';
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
import { explainMissing, importLeavesGap } from '@/lib/studio-numbering';
import { sameWork } from '@/lib/studio-same-work';
import { sendingQuestion, sentAlong, trackingQuestion } from '@/lib/studio-tracking-question';
import { correctionLock, creditsOn, creditState, creditToSend, deductedBy, deletableCreditId, newCredit, type CreditState } from '@/lib/studio-credit';
import { declarationGaps, urssafDeclarations } from '@/lib/studio-urssaf';
import { analyticsDashboardUrl } from '@/lib/analytics-policy';
import { invoiceLanguage, isPartialCredit, printedLanguage } from '@/lib/studio-invoice-i18n';
import { lostCorrections, planInvoiceSave, typeClient, typeField, typeFields, typeLines } from '@/lib/studio-invoice-form';
import { invoiceKey, invoiceLabel, invoiceRevisionPairs, invoiceView, type InvoiceDraft, type InvoiceView } from '@/lib/studio-invoice-page';
import { deletableInvoiceId, invoicePdfFilename, invoiceSendUpdate, isCredit, modifiedAfterSendProblem, parisDate, type InvoiceFieldError } from '@/lib/studio-invoice-policy';
import { collectionState, collectionSummary, daysLate, declarableRevenue, dueCents, invoicePaid, paymentToConfirm, potentialRevenue, proposedPaidAt, revenuePeriods, type CollectionState, type RevenuePeriod } from '@/lib/studio-collection';
import { lastReminder, withReminder } from '@/lib/studio-reminder';
import { addFailure, alreadySaved, createSaveQueue, mergeLoaded, sameChange, saveRequest, withPending, type EditMode, type RecordItem, type RecordKind as Kind, type SaveFailure, type SaveJob } from '@/lib/studio-save-queue';
import { paymentStatus, type BillingProfile } from '@/lib/studio-profile';
import { formatCents, normalizeAmount } from '@/lib/studio-invoice-lines';
import { AlarmClock, ArrowDownLeft, ArrowUpRight, Hourglass, BriefcaseBusiness, FolderKanban, LayoutDashboard, LogOut, Plus, ShieldCheck, ReceiptText, Search, TrendingUp, Users, Wallet, X } from 'lucide-react';

type PdfInDrive = { name: string; folder: string; invoiceId?: string | null };
const noJobs: SaveJob[] = [];
type FormError = InvoiceFieldError;

/** What opens in a dialog: everything but the invoices, which have their page. */
type DialogKind = Exclude<Kind, 'invoice'>;
/** `newId`: the id of a creation being corrected after a refusal. `restored`: the form already holds what a refused save had typed. `back`: the project to show again once a gain opened from it is closed. */
type EditorInput = { kind: DialogKind; id?: string; data: Record<string, string>; newId?: string; restored?: boolean; back?: string };
type Editor = EditorInput & { initialData: Record<string, string> };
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
const money = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n / 100);
const cents = (v?: string) => { const [whole, fraction = ''] = (v || '0').replace(',', '.').split('.'); return Number(whole || 0) * 100 + Number((fraction + '00').slice(0, 2)); };
const sum = (items: RecordItem[]) => items.reduce((total, item) => total + cents(item.data.amount), 0);
const newGain = (projectId = ''): Record<string, string> => ({ projectId, type: 'Argent économisé', proof: 'mesuré', state: 'en service', unit: '€', period: 'par mois' });
const newExtra = (projectId: string): Record<string, string> => ({ projectId, type: extraType, startedAt: parisDate() });
type InvoiceFilter = 'all' | 'unsent' | 'due' | 'late' | 'paid' | 'unconfirmed' | 'fictive';
const invoiceFilters: { key: InvoiceFilter; label: string; states?: CollectionState[] }[] = [
  { key: 'all', label: 'Toutes' }, { key: 'unsent', label: 'Non envoyées', states: ['unsent'] }, { key: 'due', label: 'À encaisser', states: ['due', 'late'] }, { key: 'late', label: 'En retard', states: ['late'] },
  { key: 'paid', label: 'Payées', states: ['paid', 'settled'] }, { key: 'unconfirmed', label: 'À confirmer' }, { key: 'fictive', label: 'Hors déclaration', states: ['fictive'] },
];
const loginMessages: Record<string, string> = {
  refuse: 'Ce compte Google n’est pas autorisé à ouvrir le studio.',
  jeton: 'Google n’a pas donné l’accès à ton Drive. Réessaie en acceptant toutes les autorisations.',
  drive: 'Compte reconnu, mais Google Drive ne répond pas. Vérifie que l’API Google Drive est activée dans le projet Google, attends quelques minutes, puis réessaie.',
  echec: 'La connexion a échoué. Réessaie.',
  config: 'La connexion n’est pas encore configurée.',
};
const failureTitles: Record<SaveJob['action'], string> = {
  payment: 'paiement non enregistré', declaration: 'déclaration non enregistrée', edit: 'modifications non enregistrées', create: 'création non enregistrée',
  send: 'envoi non enregistré', reminder: 'relance non enregistrée', deduct: 'avoir non déduit', delete: 'suppression non effectuée', pdf: 'PDF non envoyé vers Google Drive',
};
const failureTitle = ({ action, value }: SaveJob) => action === 'deduct' && !value ? 'avoir non retiré' : failureTitles[action];
const creditStates: Record<Exclude<CreditState, 'deducted'>, string> = { open: 'À déduire ou rembourser', refunded: 'Remboursé' };
/** What was typed in a form is lost when its failure is closed. */
const holdsTyping = (job: SaveJob) => job.action === 'edit' || job.action === 'create';
const leaveQuestion = 'Quitter cette facture sans enregistrer ? Ce que tu as saisi sera perdu.';
/** Invoices shown before « Voir plus », and added by each click. */
const invoicePage = 20;
const shortDate = (value: string) => value.split('-').reverse().join('/');
/**
 * Who puts a screen back where it was scrolled when one comes back to it: this entry of the history and the next one take the setting.
 * A list is gone while an invoice is shown, so the studio does it (`manual`); between sections the browser does.
 */
function scrollKeptBy(mode: ScrollRestoration) { window.history.scrollRestoration = mode; }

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
  const [formError, setFormError] = useState<FormError | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  /** The payment being typed on a row of the list. */
  const [paying, setPaying] = useState<InvoicePayment & { id: string } | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  /** The invoice shown in place of the list, as named in the URL; what is typed on its page; and the section it was opened from. */
  const [target, setTarget] = useState<InvoiceTarget | null>(null);
  const [draft, setDraft] = useState<InvoiceDraft | null>(null);
  const [origin, setOrigin] = useState<Section>('invoice');
  const view = target && !loading && !(error && !records.length) ? invoiceView(target, { records, replacements, profile, jobs: pendingJobs, failures, draft }) : null;
  const typing = !!view?.dirty;
  const pageKey = target ? invoiceKey(target) : '';
  const address = pageKey || routeHash({ section, filter: invoiceFilter });
  /** What is on screen, for the handlers of the browser: they run outside of a render. `leaving` stops a second click from going back twice. */
  const shown = useRef({ address: '', target: null as InvoiceTarget | null, section: 'overview' as Section, origin: 'invoice' as Section, typing: false, leaving: false });
  useEffect(() => { shown.current = { ...shown.current, address, target, section, origin, typing }; }, [address, target, section, origin, typing]);
  /** Where the list was left, and the invoice to find again in it. */
  const listView = useRef<{ y: number; id: string } | null>(null);
  const showRoute = useCallback((next: Section, filter: InvoiceFilter) => {
    setCreatedId(null); setSection(next); setQuery(''); setInvoiceLimit(invoicePage); setInvoiceFilter(filter); setError(''); setBackupNotice('');
  }, [setCreatedId, setSection, setQuery, setInvoiceLimit, setInvoiceFilter, setError, setBackupNotice]);
  useEffect(() => {
    /** Shows what the URL names: on arrival, and when the browser goes back or forward. */
    const follow = () => {
      if (editingRef.current) return;
      const page = shown.current;
      page.leaving = false;
      // The « skip to content » link is not an address of the studio: once the keyboard has jumped, its entry is left.
      if (window.location.hash === '#main-content') { window.history.back(); return; }
      const route = parseRoute(window.location.hash);
      if (routeHash(route) === page.address) return;
      if (page.typing && !window.confirm(leaveQuestion)) {
        // The browser has already moved: the page goes back on top of its history.
        window.history.pushState({ studio: { from: page.origin } }, '', page.address);
        return;
      }
      setDraft(null);
      setTarget(route.invoice || null);
      if (route.invoice) {
        if (!page.target) listView.current = { y: window.scrollY, id: 'id' in route.invoice ? route.invoice.id : '' };
        setOrigin(window.history.state?.studio?.from || 'invoice');
        setSection('invoice');
      } else if (route.section === page.section) setInvoiceFilter(route.filter as InvoiceFilter);
      else showRoute(route.section as Section, route.filter as InvoiceFilter);
    };
    window.addEventListener('popstate', follow);
    void Promise.resolve().then(follow);
    return () => window.removeEventListener('popstate', follow);
  }, [showRoute]);
  const lastPage = useRef('');
  useLayoutEffect(() => {
    if (lastPage.current === pageKey) return;
    lastPage.current = pageKey;
    const list = listView.current;
    window.scrollTo({ top: pageKey ? 0 : list?.y || 0, behavior: 'instant' });
    if (pageKey) {
      // Typing starts at the first field of a new invoice; a created one is announced by its title.
      const start = pageKey.includes('/facture/') ? null : document.querySelector<HTMLElement>('[data-invoice-start]');
      (start || document.getElementById('studio-invoice-title'))?.focus({ preventScroll: true });
    } else if (list) {
      const row = list.id ? document.querySelector<HTMLElement>(`[data-record="${CSS.escape(list.id)}"] .studio-list-main:enabled`) : null;
      (row || document.getElementById('studio-title'))?.focus({ preventScroll: true });
    }
  }, [pageKey]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const closeTrigger = useRef<HTMLElement | null>(null);
  // The PDF generated for the last issued or edited invoice: the same file is downloaded and sent to Google Drive.
  const pdfBlob = useRef<{ id: string; blob: Blob } | null>(null);
  const dialogOpen = !!editing;
  const dirty = !!editing && Object.keys(editing.data).some(key =>
    (editing.data[key] || '') !== (editing.initialData[key] || ''));

  const discardEditor = () => {
    setConfirmClose(false);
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
    setConfirmClose(false);
    setFormError(null);
    setProjectTab(tab);
    setEditing({ ...editor, data: { ...editor.data, ...typed }, initialData: editor.data });
    if (editing) requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      dialog.scrollTop = 0;
      dialog.querySelector<HTMLElement>('.studio-modal-close')?.focus({ preventScroll: true });
    });
  }

  /** Opens a record. After a refused save, the form holds what was typed, on top of the version now in Google Drive. */
  function openRecord(item: RecordItem, tab?: ProjectTab, back?: string) {
    if (item.kind === 'invoice') { openInvoice({ page: 'open', id: item.id }); return; }
    const failure = failures.find(entry => entry.job.id === item.id && entry.job.action === 'edit');
    openEditor({ kind: item.kind, id: item.id, data: item.data, restored: !!failure, back }, failure?.job.fields, tab);
    if (failure) setFormError({ field: failure.field || '', message: failure.reason });
  }
  function reopenFailure({ job, reason, field }: SaveFailure) {
    if (job.kind === 'invoice') { openInvoice({ page: 'open', id: job.id }); return; }
    const item = records.find(record => record.id === job.id);
    if (item) { openRecord(item); return; }
    openEditor({ kind: job.kind, data: job.fields, newId: job.action === 'create' ? job.id : undefined });
    setFormError({ field: field || '', message: reason });
  }

  /** Shows an invoice in place of the list. One address for a visit: going from an invoice to its correction does not pile up pages to go back through. */
  function openInvoice(next: InvoiceTarget) {
    if (typing && !window.confirm(leaveQuestion)) return;
    const from = target ? origin : section;
    listView.current = { y: target ? listView.current?.y || 0 : window.scrollY, id: 'id' in next ? next.id : '' };
    setEditing(null); setConfirmClose(false); setFormError(null); setPaying(null); setError('');
    setDraft(null); setTarget(next); setOrigin(from); setSection('invoice');
    if (target) { replacePage(next, from); return; }
    scrollKeptBy('manual');
    window.history.pushState({ studio: { from } }, '', invoiceKey(next));
  }
  /** Another invoice takes the place of the one on screen. A page opened from its address keeps nothing behind it to go back to. */
  function replacePage(next: InvoiceTarget, from: Section) {
    window.history.replaceState(window.history.state?.studio ? { studio: { from } } : null, '', invoiceKey(next));
  }
  /** Leaves the page of an invoice for the place it was opened from. `sure`: the question was already asked. */
  function closeInvoice(sure = false) {
    if (shown.current.leaving || (!sure && typing && !window.confirm(leaveQuestion))) return;
    setDraft(null);
    if (window.history.state?.studio) {
      shown.current = { ...shown.current, typing: false, leaving: true };
      window.setTimeout(() => { shown.current.leaving = false; }, 1000);
      window.history.back();
      return;
    }
    // Opened from its address: there is nothing behind it, so the list takes its place.
    setTarget(null);
    pushRoute('invoice', invoiceFilter, true);
  }
  function saveInvoice(newId: string): InvoiceFieldError | null {
    if (!view) return null;
    const label = view.item ? invoiceLabel(view.item, records) : view.data.invoiceNumber || `Facture ${view.data.client || view.data.name || ''}`.trim();
    const plan = planInvoiceSave(view, { newId, label, confirmUnpaid: draft?.key === view.key && !!draft.confirmUnpaid });
    if (plan && 'error' in plan) return plan.error;
    if (plan && !view.data.issuedAt && view.data.historical === 'yes' && importLeavesGap(view.data.invoiceNumber, nextNumber)
      && !window.confirm(`La prochaine facture est ${nextNumber}. Importer ${view.data.invoiceNumber} laisse des numéros sans facture entre les deux. Est-ce bien le numéro écrit sur le PDF ? Un import ne se supprime pas.`)) return { field: 'invoiceNumber', message: 'Vérifie le numéro du PDF.' };
    if (view.failure) dismissFailure(view.failure.job);
    setDraft(null);
    if (!plan) return null;
    if (plan.job.value === 'content') pdfBlob.current = null;
    queueJob(plan.job);
    if (plan.job.action === 'create') showCreated(plan.job.id);
    return null;
  }
  /** The page stays on what it has just created, and the list will show it first. */
  function showCreated(id: string) {
    const created: InvoiceTarget = { page: 'open', id };
    setQuery(''); setInvoiceLimit(invoicePage);
    listView.current = { y: 0, id };
    setTarget(created);
    replacePage(created, origin);
  }
  /** The server makes the credit note from its own copy of the invoice: it is only told which one, and how much. */
  function createCredit(original: RecordItem, cents: number) {
    // A creation sent again after a refusal keeps its id, so that it never makes two.
    const id = view?.failure?.job.id || crypto.randomUUID();
    queueJob({ id, kind: 'invoice', action: 'create', label: `Avoir sur ${invoiceLabel(original, records)}`, value: '', fields: { name: 'Avoir', creditsInvoiceId: original.id, amount: formatCents(cents) }, changes: newCredit(original, profile, cents, parisDate(), contacts), lane: 'numbers' });
    showCreated(id);
  }
  /** Deducts a credit note from an unsent invoice, or takes it back. Its PDF is then made again. */
  function deductCredit(invoice: RecordItem, credit?: RecordItem) {
    pdfBlob.current = null;
    const { invoiceNumber = '', issueDate = '', amount = '' } = credit?.data || {};
    queueJob({ id: invoice.id, kind: 'invoice', action: 'deduct', value: credit?.id || '', fields: {}, label: invoiceLabel(invoice, records), changes: { deductsCreditId: credit?.id || '', deductsCreditNumber: invoiceNumber, deductsCreditDate: issueDate, deductedAmount: amount } });
  }
  /** Drops what is typed or was refused. False when the answer is to keep it. */
  function discardInvoice(): boolean {
    if (!view || (!(view.stuck && !typing) && !window.confirm(view.item ? 'Abandonner tes modifications ?' : 'Abandonner cette facture ? Ce que tu as saisi sera perdu.'))) return false;
    setDraft(null);
    if (view.failure) dismissFailure(view.failure.job);
    if (!view.item) closeInvoice(true);
    return true;
  }

  useEffect(() => {
    if (confirmClose) dialogRef.current?.querySelector<HTMLElement>('.studio-keep-editing')?.focus();
  }, [confirmClose]);

  useEffect(() => {
    if (!dialogOpen) return;
    const dialog = dialogRef.current;
    const previous = trigger.current;
    // A mobile keyboard should open only when the user selects a text field.
    dialog?.querySelector<HTMLElement>('.studio-modal-close')?.focus({ preventScroll: true });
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
  });

  useEffect(() => {
    if (!dirty && !typing) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, typing]);

  useEffect(() => {
    if (!formError || confirmClose) return;
    const dialog = dialogRef.current;
    const control = formError.field && dialog?.querySelector<HTMLElement>(
      `[data-field="${CSS.escape(formError.field)}"]`,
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
  const reload = async () => { await load(); };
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
  async function logout() {
    if ((unsaved || typing) && !window.confirm('Des modifications ne sont pas encore enregistrées. Te déconnecter maintenant ?')) return;
    queue.cancelWaiting(); setFailures([]); setDraft(null);
    await fetch('/api/studio/session', { method: 'DELETE' });
    setAuth(false); setRecords(() => []); setProfile(null); setEditing(null); setCreatedId(null); pdfBlob.current = null; setFormError(null);
    if (target) { setTarget(null); pushRoute('invoice', invoiceFilter, true); }
  }
  /** Sends the PDF of an invoice to Google Drive. A failure never hides the invoice: it leaves a retry button. */
  async function sendPdf(id: string, label: string) {
    const record = storedRef.current.find(item => item.id === id);
    if (!record || record.data.historical === 'yes') return;
    try {
      const blob = await buildInvoicePdf(record.data);
      pdfBlob.current = { id, blob };
      const response = await fetch(`/api/studio/invoice-pdf?id=${encodeURIComponent(id)}&v=2`, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: blob, signal: AbortSignal.timeout(60_000) });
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
    if (!editing || confirmClose) return;
    setFormError(null);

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

    const { initialData, kind } = editing;
    const data = kind === 'gain' ? normalizeGain(editing.data) : typedAmount ? { ...editing.data, amount: typedAmount } : editing.data;
    const name = data.name.trim();
    if (!backToProject()) setEditing(null);
    if (!editing.id) {
      queueJob({ id: editing.newId || crypto.randomUUID(), kind, action: 'create', label: name, value: '', fields: data, changes: data });
      return;
    }
    const { id } = editing;
    const mode: EditMode = 'record';
    // Only what was changed is sent: the rest keeps the value now in Google Drive.
    const changed = Object.fromEntries(Object.keys({ ...initialData, ...data }).filter(key => (data[key] || '') !== (initialData[key] || '')).map(key => [key, data[key] || '']));
    // A save refused while this form was open is not lost: it goes along with this one.
    const refused = editing.restored ? undefined : failures.find(failure => failure.job.id === id && failure.job.action === 'edit' && failure.job.value === mode);
    const fields = { ...refused?.job.fields, ...changed };
    if (!Object.keys(fields).length) return;
    queueJob({ id, kind, action: 'edit', label: name, value: mode, fields, changes: fields });
  }

  /** Shows the change at once and saves it in the background, so that several invoices can be handled in a row. */
  function updateInvoiceTracking(item: RecordItem, update: 'payment' | 'declaration', value: string, paidOn?: string, method?: string) {
    if (!item.data.issuedAt) return;
    const question = trackingQuestion(item, counted, update, value);
    if (question && !window.confirm(question)) return;
    const changes: Record<string, string> = update === 'payment'
      ? isCredit(item.data) ? { status: value, paidAt: value === 'Payé' ? paidOn || '' : '' }
      : { status: value, paymentUnconfirmed: '', paidAt: value === 'Payé' ? paidOn || item.data.paidAt || parisDate() : '', unsent: '', sentAt: item.data.unsent === 'yes' ? parisDate() : item.data.sentAt || '' }
      : { declared: value };
    // Paid or claimed, an invoice was sent.
    const follow = update === 'payment' ? creditSending(item, parisDate()) : undefined;
    queueJob({ id: item.id, kind: 'invoice', action: update, value, fields: paidOn ? { paidAt: paidOn, ...(method ? { paymentMethod: method } : {}) } : {}, changes: method ? { ...changes, paymentMethod: method } : changes, label: invoiceLabel(item, records), follow });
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
  }
  async function finishJob(job: SaveJob, record?: RecordItem) {
    if (job.action === 'delete') {
      touched.current.set(job.id, ++clock.current);
      setRecords(current => current.filter(item => item.id !== job.id));
    } else if (record) replaceRecord(record);
    if (job.follow) queueJob(job.follow);
    if (job.kind !== 'invoice') return;
    const issued = job.action === 'create' || (job.action === 'edit' && job.value === 'issue');
    // Its own page already says that it is created.
    const onItsPage = shown.current.target?.page === 'open' && shown.current.target.id === job.id;
    if (issued && !onItsPage) setCreatedId(job.id);
    const kept = record && lostCorrections(job, record);
    if (kept) setFailures(current => addFailure(current, kept));
    if (issued || job.action === 'deduct' || (job.action === 'edit' && job.value === 'content')) await sendPdf(job.id, record?.data.invoiceNumber || job.label);
    // The missing numbers and the next one changed: read again without holding anything back.
    if (issued || job.action === 'delete') { void load(); void loadPdfs(); }
  }

  /** Notes today's reminder of a late invoice. The save goes on in the background. */
  function noteReminder(item: RecordItem, day: string) {
    queueJob({ id: item.id, kind: 'invoice', action: 'reminder', value: day, fields: {}, changes: { reminderHistory: withReminder(item.data, day) }, label: invoiceLabel(item, records) });
  }

  /** Notes a sending. Returns why the date cannot be accepted, or an empty text. */
  function recordInvoiceSend(item: RecordItem, sentOn: string): string {
    const { data, error: problem } = invoiceSendUpdate(item.data, sentOn, parisDate(), replacements.get(item.id)?.data.issueDate);
    if (!data) return problem || 'Date d’envoi invalide.';
    if (item.data.unsent === 'yes' && !window.confirm(sendingQuestion(item, counted))) return '';
    queueJob({ id: item.id, kind: 'invoice', action: 'send', value: sentOn, fields: {}, changes: { unsent: data.unsent, sentAt: data.sentAt, sendHistory: data.sendHistory }, label: invoiceLabel(item, records), follow: creditSending(item, sentOn) });
    return '';
  }
  /** The credit note that an unsent invoice deducts leaves with it, once the invoice itself is saved as sent. */
  function creditSending(invoice: RecordItem, sentOn: string): SaveJob | undefined {
    const credit = sentAlong(invoice, records);
    const sending = credit && invoiceSendUpdate(credit.data, sentOn < credit.data.issueDate ? credit.data.issueDate : sentOn, parisDate()).data;
    return credit && sending && { id: credit.id, kind: 'invoice', action: 'send', value: sending.sentAt, fields: {}, changes: { unsent: sending.unsent, sentAt: sending.sentAt, sendHistory: sending.sendHistory }, label: credit.data.invoiceNumber };
  }
  const sendPdfAgain = (item: RecordItem) => queueJob({ id: item.id, kind: 'invoice', action: 'pdf', value: '', fields: {}, changes: {}, label: invoiceLabel(item, records) });

  /** Downloads the PDF of a created invoice. Returns what went wrong, or an empty text. */
  async function downloadInvoice({ id, data, problem }: RecordItem): Promise<string> {
    if (pdfBusy) return '';
    setPdfBusy(true);
    try {
      const filename = invoicePdfFilename(data.invoiceNumber);
      // A file to fix may no longer say what was sent: only the PDF kept beside it does.
      if (data.historical === 'yes' || problem) {
        const response = await fetch(`/api/studio/original?id=${id}`, { cache: 'no-store' });
        if (!response.ok) throw new Error('Le PDF original ne peut pas être téléchargé. Réessaie.');
        saveBlob(await response.blob(), filename);
        return '';
      }
      // A sent invoice has its exact file in Google Drive: that one is given, not a new copy, unless its language was changed since.
      // What is saved decides: an invoice marked as sent a moment ago may still have the PDF of its former content there.
      const saved = storedRef.current.find(record => record.id === id)?.data;
      const archived = saved?.pdfFileId && saved.unsent !== 'yes' ? await fetch(`/api/studio/original?id=${id}`, { cache: 'no-store' }).catch(() => null) : null;
      if (archived?.ok) {
        const file = await archived.blob();
        const language = printedLanguage(await file.text());
        saveBlob(language && language !== invoiceLanguage(data.language) ? await buildInvoicePdf(data) : file, filename);
        return '';
      }
      // While a change is being saved, the PDF kept here may still be the one of the change before.
      const current = pendingJobs.some(job => job.id === id && (job.action === 'edit' || job.action === 'deduct')) ? null : pdfBlob.current;
      saveBlob(current?.id === id ? current.blob : await buildInvoicePdf(data), filename);
      return '';
    } catch (e) {
      return e instanceof Error ? e.message : 'Export PDF impossible. Réessaie.';
    } finally {
      setPdfBusy(false);
    }
  }

  function remove(item: RecordItem) {
    const linked = item.kind === 'contact' ? contactInvoices(records, item.id).length : 0;
    const message = linked > 0
      ? `Supprimer « ${item.data.name} » ? ${plural(linked, 'facture')} ${linked > 1 ? 'sont liées' : 'est liée'} à ce contact. ${linked > 1 ? 'Elles gardent' : 'Elle garde'} leur propre copie des coordonnées du client. Le fichier du contact ira dans la corbeille de Google Drive.`
      : isCredit(item.data)
        ? `Supprimer l’avoir ${item.data.invoiceNumber} ? Fais-le seulement si tu ne l’as jamais envoyé. Son numéro sera réutilisé, et ${item.data.creditsInvoiceNumber} comptera comme avant. Son fichier et son PDF iront dans la corbeille de Google Drive.`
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
  /** Amount and date are required for a new expense; older files without them stay editable. */
  const requiredNewExpense = (key: string) => editing?.kind === 'expense' && !editing.id && (key === 'amount' || key === 'date');
  function updateField(key: string, value: string) {
    setFormError(current => current?.field === key ? null : current);
    setEditing(current => {
      if (!current) return current;
      const data = { ...current.data, [key]: value };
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
      return { ...current, data };
    });
  }
  // A sent invoice edited afterwards stays in the money totals (its data is readable); only unreadable files are left out.
  const counted = records.filter(r => !r.problem || r.problem === modifiedAfterSendProblem);
  const revenue = revenueTotals(counted); const expenses = healthy.filter(r => r.kind === 'expense' && r.data.status === 'Payé');
  const today = parisDate();
  const collection = collectionSummary(counted, today);
  /** What the filter « Non envoyées » lists: the credit notes too. */
  const unsentCount = collection.unsentCount + counted.filter(item => item.kind === 'invoice' && isCredit(item.data) && item.data.unsent === 'yes').length;
  const lastInvoice = invoiceItems.find(item => item.id === deletableInvoiceId(invoiceItems));
  /** The last invoice and the last credit note, when they were never sent nor used. */
  const deletable = new Set([lastInvoice && !correctionLock(lastInvoice, invoiceItems) ? lastInvoice.id : null, deletableCreditId(invoiceItems)]);
  const periodRevenue = declarableRevenue(counted, revenuePeriod, today);
  const periodExpenses = expensePeriodTotal(healthy, expensePeriod, today);
  const periodPotential = potentialRevenue(counted, revenuePeriod, today);
  const shownProjects = overviewProjects(projects);
  function pushRoute(next: Section, filter: InvoiceFilter, replace = false) {
    const hash = routeHash({ section: next, filter });
    if (hash !== window.location.hash) window.history[replace ? 'replaceState' : 'pushState'](null, '', hash || `${window.location.pathname}${window.location.search}`);
  }
  function navigate(next: Section, filter: InvoiceFilter = 'all') {
    if (typing && !window.confirm(leaveQuestion)) return;
    listView.current = null;
    setDraft(null); setTarget(null); showRoute(next, filter);
    scrollKeptBy('auto');
    pushRoute(next, filter);
  }
  const todo = todoList(counted, today);
  const toExplain = explainMissing(missing, profile?.numberNotes).open;
  // With an invoice that cannot be read, the totals are short: asking to declare less would be wrong.
  const unreadable = problems.some(r => r.kind === 'invoice' && r.problem !== modifiedAfterSendProblem);
  const gaps = unreadable ? [] : declarationGaps(counted, urssafDeclarations(profile?.urssafDeclarations));
  const todoLimit = 5;
  const openById = (id: string) => { const item = records.find(record => record.id === id); if (item) openRecord(item); };
  const todoPanel = <section className="studio-panel studio-todo" aria-labelledby="studio-todo-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">AUJOURD’HUI</p><h2 id="studio-todo-title" tabIndex={-1}>À faire</h2></div></div>
    {todoCount(todo) + gaps.length + toExplain.length ? <ul className="studio-todo-list">
      {profile && <UrssafGaps gaps={gaps} today={today} profile={profile} base={profileBase} onSaved={reload}/>}
      {todo.late.slice(0, todoLimit).map(item => <li key={`late-${item.id}`}><button type="button" className="studio-todo-row" onClick={() => openById(item.id)}><span className="studio-project-icon"><AlarmClock size={17}/></span><span><strong>{[item.number, item.client].filter(Boolean).join(' · ')}</strong><small>{item.twin ? `Même travail que ${item.twin}, déjà payée` : <>{item.cents === null ? '' : `${money(item.cents)} · `}{plural(item.days, 'jour')} de retard</>}</small></span><span className="studio-tag studio-tag-late">{item.twin ? 'À vérifier' : 'À relancer'}</span></button></li>)}
      {todo.late.length > todoLimit && <li><button type="button" className="studio-todo-more" onClick={() => navigate('invoice', 'late')}>Voir les {todo.late.length} factures en retard</button></li>}
      {todo.unsent.slice(0, todoLimit).map(item => <li key={`unsent-${item.id}`}><button type="button" className="studio-todo-row" onClick={() => openById(item.id)}><span className="studio-project-icon"><ReceiptText size={17}/></span><span><strong>{[item.number, item.client].filter(Boolean).join(' · ')}</strong><small>{item.twin ? `Même travail que ${item.twin}, déjà payée` : item.credit ? `Avoir ${item.credit} à déduire avant l’envoi` : item.cents === null ? 'Pas encore envoyée' : `${money(item.cents)} · pas encore envoyée`}</small></span><span className={item.twin || item.credit ? 'studio-tag studio-tag-late' : 'studio-tag'}>{item.twin || item.credit ? 'À vérifier' : 'À envoyer'}</span></button></li>)}
      {todo.unsent.length > todoLimit && <li><button type="button" className="studio-todo-more" onClick={() => navigate('invoice', 'unsent')}>Voir les {todo.unsent.length} factures à envoyer</button></li>}
      {todo.credits.slice(0, todoLimit).map(item => <li key={`credit-${item.id}`}><button type="button" className="studio-todo-row" onClick={() => openById(item.id)}><span className="studio-project-icon"><ReceiptText size={17}/></span><span><strong>{[item.number, item.client].filter(Boolean).join(' · ')}</strong><small>{item.state === 'unsent' ? 'Avoir à envoyer' : `${money(item.cents ?? 0)} à déduire ou à rembourser`}</small></span><span className="studio-tag">{item.state === 'unsent' ? 'À envoyer' : 'À régler'}</span></button></li>)}
      {todo.dated.slice(0, todoLimit).map(item => <li key={`dated-${item.id}`}><button type="button" className="studio-todo-row" onClick={() => openById(item.id)}><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : <BriefcaseBusiness size={17}/>}</span><span><strong>{item.name}</strong><small>{item.next ? `${item.next} · ` : ''}<time dateTime={item.date} className={isDue(item.date, today) ? 'studio-next-late' : undefined}>{isDue(item.date, today) ? 'à faire depuis le' : 'pour le'} {shortDate(item.date)}</time></small></span><span className="studio-tag">{item.kind === 'contact' ? 'Contact' : 'Projet'}</span></button></li>)}
      {todo.dated.length > todoLimit && <li><p className="studio-todo-more">Et {plural(todo.dated.length - todoLimit, 'autre action')} dans les 7 jours.</p></li>}
      {todo.unconfirmed.length > 0 && <li><button type="button" className="studio-todo-row" onClick={() => todo.unconfirmed.length === 1 ? openById(todo.unconfirmed[0].id) : navigate('invoice', 'unconfirmed')}><span className="studio-project-icon"><ReceiptText size={17}/></span><span><strong>{todo.unconfirmed.length === 1 ? todo.unconfirmed[0].number : plural(todo.unconfirmed.length, 'facture')} : payée{todo.unconfirmed.length > 1 && 's'} ou pas ?</strong><small>{todo.unconfirmed.map(item => item.number).slice(0, todoLimit).join(', ')}</small></span><span className="studio-tag">À confirmer</span></button></li>}
      {toExplain.length > 0 && <li><button type="button" className="studio-todo-row" onClick={() => navigate('invoice')}><span className="studio-project-icon"><ReceiptText size={17}/></span><span><strong>{plural(toExplain.length, 'numéro')} à expliquer</strong><small>{toExplain.slice(0, 2 * todoLimit).join(', ')}{toExplain.length > 2 * todoLimit && '…'}</small></span><span className="studio-tag">À classer</span></button></li>}
    </ul> : <p className="studio-todo-empty">Rien à faire pour le moment.</p>}</section>;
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
  /** Another counted invoice for the same work, when this one counts too. */
  function twinOf({ id, data }: { id?: string; data: RecordItem['data'] }) {
    const [twin] = data.declared === 'yes' ? sameWork({ id, data }, counted) : [];
    return twin && { id: twin.id, number: twin.data.invoiceNumber, paid: invoicePaid(twin.data), cents: dueCents(twin.data) ?? 0 };
  }
  const createdInvoice = createdId ? records.find(item => item.id === createdId && !item.creating) : undefined;
  const createdEnding = createdInvoice && isCredit(createdInvoice.data) ? '' : 'e';
  const savingIds = new Set(pendingJobs.map(job => job.id));
  /** Google Drive may still refuse the new content of these invoices: sent or paid now, they would be locked with the former one. */
  const rewritingIds = new Set(pendingJobs.filter(job => job.action === 'deduct' || (job.action === 'edit' && job.value === 'content')).map(job => job.id));
  const orphanPdfs = drivePdfs.filter(pdf => !pdf.invoiceId);
  /** The open invoice, once it is created: each action on its follow-up is saved at once. */
  const opened = view?.status === 'ready' && view.item?.data.issuedAt ? view.item : undefined;
  const saving = !!opened && pendingJobs.some(job => job.id === opened.id && (job.action === 'pdf' || job.action === 'create' || rewritingIds.has(opened.id) || (job.action === 'edit' && job.value !== 'tracking')));
  const tracking: InvoiceTrackingProps | undefined = opened && {
    item: opened, records: counted, today, label: invoiceLabel(opened, records), pdfBusy,
    sendingPdf: saving,
    successor: replacements.get(opened.id), twin: twinOf(opened), deletable: deletable.has(opened.id), predecessor: opened.data.replacesInvoiceId ? records.find(record => record.id === opened.data.replacesInvoiceId) : undefined,
    onPay: (day, method) => updateInvoiceTracking(opened, 'payment', 'Payé', day, method),
    onUnpaid: () => updateInvoiceTracking(opened, 'payment', 'Non payé'),
    onDeclare: declared => updateInvoiceTracking(opened, 'declaration', declared ? 'yes' : ''),
    onSend: day => recordInvoiceSend(opened, day), onNote: day => noteReminder(opened, day),
    onSendPdf: () => sendPdfAgain(opened), onDownload: downloadInvoice,
    onCredit: id => openInvoice({ page: 'credit', id }), onDeduct: credit => deductCredit(opened, credit),
    onOpen: id => openInvoice({ page: 'open', id }), onCorrect: () => openInvoice({ page: 'correct', id: opened.id }),
  };
  const dueDays = invoiceSettings(profile).dueDays;
  const similar = view && !view.data.issuedAt && !view.item ? twinOf({ id: view.id, data: view.data }) : undefined;
  const caution = similar && `Déjà facturé ? ${similar.number} (${money(similar.cents)}, ${similar.paid ? 'payée' : 'non payée'}) : même client, même date de prestation, même première ligne.`;
  /** What is typed on the page of an invoice is laid over it: `change` starts from what was typed just before. */
  const typeIn = (change: (current: InvoiceDraft | null, page: InvoiceView) => InvoiceDraft) => { if (view) setDraft(current => change(current, view)); };
  const backLabel = origin === 'invoice' ? 'Factures' : sections.find(item => item.key === origin)!.label;
  // A refusal of the invoice on screen is told on its page.
  const notices = failures.filter(({ job }) => !(view?.failure && view.failure.job.id === job.id && holdsTyping(job)));
  /** What an invoice is worth, or takes away: a credit note is written with its sign. */
  function invoiceAmount({ data }: RecordItem) {
    const due = dueCents(data);
    return due === null ? '' : money(isCredit(data) ? -due : due);
  }
  function creditTag(item: RecordItem) {
    const state = creditState(item, counted);
    if (creditToSend(item, counted)) return 'À envoyer';
    return state === 'deducted' ? `Déduit de ${deductedBy(item.id, counted)?.data.invoiceNumber}` : creditStates[state];
  }
  function gainAmount(item: RecordItem) {
    if (item.data.type === extraType) return Number(item.data.hours) > 0 ? hoursText(Number(item.data.hours)) : '';
    const cents = gainFacts.get(item.id)?.perYearCents;
    return cents === null || cents === undefined ? '' : `${euroText(cents, true)} ${item.data.period === 'une fois' ? 'une fois' : 'par an'}`;
  }
  const matched = useMemo(() => {
    const states = section === 'invoice' ? invoiceFilters.find(filter => filter.key === invoiceFilter)?.states : undefined;
    const inFilter = (r: RecordItem) => invoiceFilter === 'unconfirmed' ? paymentToConfirm(r.data) : invoiceFilter === 'unsent' && isCredit(r.data) ? r.data.unsent === 'yes' : !states || states.includes(collectionState(r.data, parisDate()) as CollectionState);
    const filtered = records.filter(r => r.kind === section
      && (section !== 'invoice' || invoiceFilter === 'all' || (!r.problem && !replacements.has(r.id) && inFilter(r)))
      && (section !== 'project' || r.problem || !!query || filterProjects([r], projectFilter).length > 0)
      && matchesSearch(r.kind === 'invoice' ? invoiceSearchFields(r.data) : r.data, query));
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
    <main id="main-content" className="studio-main" inert={dialogOpen}><header className="studio-topbar"><span>ESPACE PERSONNEL <span className="studio-slash">/</span> <strong>{current.label}</strong></span><div className="studio-topbar-actions"><Link href="/">Voir le portfolio <ArrowUpRight size={15}/></Link><button onClick={logout} className="studio-mobile-logout" aria-label="Se déconnecter"><LogOut size={17}/></button></div></header><div className="studio-content">{!target && <div className="studio-heading"><div><p className="studio-eyebrow">TON ESPACE DE TRAVAIL</p><h1 id="studio-title" tabIndex={-1}>{section === 'overview' ? 'Bonjour Wael,' : section === 'backup' ? 'Réglages et sauvegardes' : current.label}</h1><p>{section === 'overview' ? 'Une vue claire sur tes projets et ton activité.' : section === 'backup' ? 'Tes coordonnées de facturation, une copie de tes données et les registres.' : forms[section].intro}</p></div>{section !== 'overview' && section !== 'backup' && <button className="studio-primary" disabled={loading} onClick={() => section === 'invoice' ? openInvoice({ page: 'new' }) : openEditor({ kind: section, data: section === 'expense' ? { status: 'Payé' } : section === 'gain' ? newGain() : {} })}><Plus size={17}/> Ajouter {section === 'invoice' ? 'une facture' : section === 'expense' ? 'une dépense' : `un ${forms[section].singular}`}</button>}</div>}
    {section === 'invoice' && !target && !loading && <button className="studio-import-invoice" onClick={() => openInvoice({ page: 'import' })}>Importer une facture existante</button>}
    {error && !editing && <div className="studio-notice error" role="alert">{error} <button onClick={() => void load()}>Recharger</button></div>}
    {loading ? <div className="studio-empty">Chargement de ton espace…</div> : error && records.length === 0 ? <div className="studio-empty">Les données ne sont pas disponibles.</div> : view?.original && view.status === 'ready' ? <CreditForm key={view.key} original={view.original} records={counted} backLabel={backLabel} refused={view.failure && { reason: view.failure.reason, amount: view.failure.job.fields.amount }} onCreate={cents => createCredit(view.original!, cents)} onBack={() => closeInvoice()}/>
      : view?.item && isCredit(view.data) && view.status !== 'problem' ? <CreditPage key={view.key} item={view.item} records={counted} today={today} backLabel={backLabel} deletable={deletable.has(view.item.id)} saving={saving} pdfBusy={pdfBusy} onBack={() => closeInvoice()} onOpen={id => openInvoice({ page: 'open', id })}
          onDownload={() => downloadInvoice(view.item!)} onSend={day => recordInvoiceSend(view.item!, day)} onSendPdf={() => sendPdfAgain(view.item!)}
          onDeduct={invoice => { deductCredit(invoice, view.item); openInvoice({ page: 'open', id: invoice.id }); }}
          onRefund={(day, method) => updateInvoiceTracking(view.item!, 'payment', 'Payé', day, method)} onKeep={() => updateInvoiceTracking(view.item!, 'payment', 'Non payé')}/>
      : view ? <InvoicePage key={view.key} view={view}
      backLabel={backLabel}
      tracking={tracking}
      revisions={view.item ? invoiceRevisionPairs(view.item.id, records, replacements) : []}
      editor={{ contacts, projects, suggestedNumber: nextNumber, dueDays }}
      caution={caution}
      confirmUnpaid={draft?.key === view.key && !!draft.confirmUnpaid}
      onConfirmUnpaid={confirmed => typeIn((current, page) => ({ ...typeFields(current, page, {}), confirmUnpaid: confirmed }))}
      onField={(key, value) => typeIn((current, page) => typeField(current, page, key, value, dueDays))}
      onFields={fields => typeIn((current, page) => typeFields(current, page, fields))}
      onClient={id => typeIn((current, page) => typeClient(current, page, contacts.find(item => item.id === id)))}
      onLines={lines => typeIn((current, page) => typeLines(current, page, lines))}
      archive={view.status === 'problem' && view.item?.data.pdfFileId ? { busy: pdfBusy, onDownload: () => downloadInvoice(view.item!) } : undefined}
      onSave={saveInvoice} onDiscard={discardInvoice} onBack={() => closeInvoice()} onOpen={id => openInvoice({ page: 'open', id })}
      preview={() => renderInvoicePdf(previewData(view.data, nextNumber), { preview: true })}/> : section === 'overview' ? <><ValueAlerts projects={tracked} onOpen={openValue}/>{problems.length > 0 && <div className="studio-notice error" role="status">{plural(problems.length, 'fichier')} à corriger dans Google Drive, {problems.length > 1 ? 'signalés dans leur section et absents des totaux' : 'signalé dans sa section et absent des totaux'}. Une facture modifiée après son envoi reste comptée. L’historique du fichier dans Google Drive garde la version précédente.</div>}{todoPanel}<div className="studio-stats"><button type="button" onClick={() => navigate('invoice', 'due')}><span>À encaisser</span><strong>{money(collection.toCollect)}</strong><small><Hourglass size={14}/> {collection.toCollectCount ? plural(collection.toCollectCount, 'facture envoyée') : 'Rien en attente'}{collection.unsentCount > 0 && ` · ${plural(collection.unsentCount, 'non envoyée')}`}</small></button><button type="button" className={collection.lateCount ? 'studio-stat-alert' : ''} onClick={() => navigate('invoice', 'late')}><span>En retard</span><strong>{money(collection.late)}</strong><small><AlarmClock size={14}/> {collection.lateCount ? `${plural(collection.lateCount, 'facture')} à relancer` : 'Aucun retard'}</small></button><button type="button" onClick={() => navigate('expense')}><span>Dépenses déjà payées</span><strong>{money(sum(expenses))}</strong><small><ArrowUpRight size={14}/> Voir les dépenses</small></button></div><ValueOverview projects={tracked} profile={profile} base={profileBase} onOpen={openValue} onSaved={reload}/><section className="studio-panel studio-revenue" aria-labelledby="studio-revenue-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">URSSAF</p><h2 id="studio-revenue-title">Chiffre d’affaires à déclarer</h2></div><label><span className="sr-only">Période du chiffre d’affaires</span><select value={revenuePeriod} onChange={event => setRevenuePeriod(event.target.value as RevenuePeriod)}>{revenuePeriods.map(period => <option key={period.key} value={period.key}>{period.label}</option>)}</select></label></div><div className="studio-revenue-body"><strong>{money(periodRevenue.total)}</strong><p>{periodRevenue.count ? plural(periodRevenue.count, 'facture encaissée') : 'Aucun encaissement'} du {shortDate(periodRevenue.from)} au {shortDate(periodRevenue.to)}, sur les factures cochées « À déclarer ».</p>{periodRevenue.withoutPaymentDate > 0 && <p className="studio-revenue-warning">{plural(periodRevenue.withoutPaymentDate, 'facture')} sans date d’encaissement : la date de facture est utilisée. Renseigne la date dans la fiche pour un montant exact.</p>}{collection.unconfirmedCount > 0 && <p className="studio-revenue-warning">{plural(collection.unconfirmedCount, 'facture importée')} avec un paiement à confirmer, non comptée{collection.unconfirmedCount > 1 ? 's' : ''}.</p>}<UrssafEstimate records={counted} period={revenuePeriod} today={today} profile={profile} base={profileBase} onSaved={reload}/>{profile && <UrssafDeclarationNote key={revenuePeriod} records={counted} shown={revenuePeriod} today={today} profile={profile} base={profileBase} onSaved={reload}/>}<div className="studio-revenue-potential"><span>Si toutes les factures de la période étaient payées</span><strong>{money(periodPotential.total)}</strong><small>{periodPotential.count ? `${plural(periodPotential.count, 'facture émise')} sur la période, à déclarer ou non` : 'Aucune facture émise sur la période'}{periodPotential.undeclaredCount > 0 && `, dont ${money(periodPotential.undeclared)} sur ${plural(periodPotential.undeclaredCount, 'facture')} hors déclaration`}. Datées par la date de facture.</small></div><p className="studio-revenue-total"><ArrowDownLeft size={14}/> Encaissé au total sur les factures à déclarer : {money(revenue.declared)}</p></div></section><section className="studio-panel studio-visits" aria-labelledby="studio-visits-title"><div className="studio-panel-head"><div><p className="studio-eyebrow">TON PORTFOLIO</p><h2 id="studio-visits-title">Visites du site</h2></div><a className="studio-visits-link" href={analyticsDashboardUrl} target="_blank" rel="noreferrer">Ouvrir les statistiques ↗</a></div><div className="studio-visits-body"><AnalyticsPreference/></div></section><div className="studio-overview-grid"><section className="studio-panel"><div className="studio-panel-head"><div><p className="studio-eyebrow">À GARDER EN VUE</p><h2>Tes projets</h2></div><button onClick={() => navigate('project')}>Tout voir →</button></div>{shownProjects.length ? <div className="studio-project-list">{shownProjects.slice(0, 6).map(p => <button className="studio-project-row" key={p.id} onClick={() => openRecord(p)}><span className="studio-project-icon"><BriefcaseBusiness size={17}/></span><span><strong>{p.data.name}</strong><small>{p.data.next || p.data.category || (p.data.nextDate ? '' : 'Prochaine action à préciser')}{p.data.nextDate && <>{p.data.next ? ' · ' : ''}<time dateTime={p.data.nextDate} className={isDue(p.data.nextDate, today) ? 'studio-next-late' : undefined}>pour le {shortDate(p.data.nextDate)}</time></>}</small></span><span className="studio-tag">{p.data.priority || 'À définir'}</span></button>)}</div> : <div className="studio-empty">Ajoute ton premier projet pour commencer.</div>}</section></div></> : section === 'backup' ? <><BillingProfileForm key={profile?.invoiceSequence || 'unset'} profile={profile} base={profileBase} numbered={invoiceItems.some(item => item.data.issuedAt)} onSaved={reload}/><InvoiceSettingsForm profile={profile} base={profileBase} onSaved={reload}/><div className="studio-panel studio-backup"><p className="studio-eyebrow">TES DONNÉES</p><h2>Une copie à conserver chez toi</h2><p>Télécharge régulièrement une copie de tes projets, gains, contacts, factures et dépenses. Le fichier contient des informations privées : conserve-le dans un espace protégé. Tes fiches existent aussi comme fichiers dans ton Google Drive, qui garde leurs versions précédentes.</p><button className="studio-primary" disabled={backupBusy} onClick={() => void exportBackup()}>Télécharger la sauvegarde</button><div className="studio-divider"/><section className="studio-registers" aria-labelledby="studio-registers-title"><h2 id="studio-registers-title">Registres</h2><p>Le livre des recettes et le registre des achats d’une année, au format CSV pour Excel.</p><label className="studio-register-year"><span>Année</span><select value={registerYear} onChange={event => setRegisterYear(Number(event.target.value))}>{registerYears(counted, Number(today.slice(0, 4))).map(year => <option key={year} value={year}>{year}</option>)}</select></label><div className="studio-register-actions"><button type="button" className="studio-secondary" onClick={() => downloadRegister('revenue')}>Livre des recettes {registerYear}</button><button type="button" className="studio-secondary" onClick={() => downloadRegister('purchases')}>Registre des achats {registerYear}</button></div><p>Une facture sans date d’encaissement est classée à sa date de facture et signalée dans la dernière colonne.</p></section><div className="studio-divider"/><h2>Importer une sauvegarde</h2><p>Les éléments absents seront ajoutés. Les éléments déjà présents ne seront ni modifiés ni remplacés.</p><label className="studio-file-label">Choisir un fichier JSON<input type="file" accept="application/json,.json" disabled={backupBusy} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void importBackup(file); }}/></label>{backupNotice && <p className="studio-backup-notice" role="status">{backupNotice}</p>}</div></> : <><div className="studio-section-bar"><div>{section === 'invoice' ? <><strong>{visible.length}</strong> sur <strong>{matched.length}</strong> {matched.length > 1 ? 'factures' : 'facture'}</> : <><strong>{visible.length}</strong> {visible.length > 1 ? 'éléments' : 'élément'}</>}</div><label className="studio-search"><Search size={17}/><span className="sr-only">Rechercher</span><input value={query} onChange={e => {setQuery(e.target.value); setInvoiceLimit(invoicePage);}} placeholder="Rechercher…" /></label></div>{section === 'project' && <div className="studio-invoice-filters" role="group" aria-label="Filtrer les projets">{projectFilters.map(filter => <button key={filter.key} type="button" aria-pressed={projectFilter === filter.key} onClick={() => setProjectFilter(filter.key)}>{filter.label}</button>)}</div>}{section === 'invoice' && <div className="studio-invoice-filters" role="group" aria-label="Filtrer les factures">{invoiceFilters.filter(filter => filter.key !== 'unconfirmed' || collection.unconfirmedCount > 0 || invoiceFilter === 'unconfirmed').map(filter => <button key={filter.key} type="button" aria-pressed={invoiceFilter === filter.key} onClick={() => { setInvoiceFilter(filter.key); setInvoiceLimit(invoicePage); pushRoute('invoice', filter.key, true); }}>{filter.label}{filter.key === 'unsent' && unsentCount > 0 && <span>{unsentCount}</span>}{filter.key === 'due' && collection.toCollectCount > 0 && <span>{collection.toCollectCount}</span>}{filter.key === 'late' && collection.lateCount > 0 && <span>{collection.lateCount}</span>}{filter.key === 'unconfirmed' && collection.unconfirmedCount > 0 && <span>{collection.unconfirmedCount}</span>}</button>)}</div>}{section === 'invoice' && <>{profile && <MissingNumbers missing={missing} profile={profile} base={profileBase} onSaved={reload}/>}{orphanPdfs.length > 0 && <details className="studio-profile studio-drive-pdfs"><summary>PDF dans Google Drive sans fiche ({orphanPdfs.length})</summary><p>Ces PDF sont dans ton dossier de factures, mais aucune fiche du Studio ne leur correspond.</p><ul>{orphanPdfs.map(pdf => <li key={`${pdf.folder}/${pdf.name}`}><span>{pdf.folder}</span> {pdf.name}</li>)}</ul></details>}{drivePdfsError && <p className="studio-drive-pdfs-error" role="status">{drivePdfsError}</p>}</>}{section === 'expense' && <section className="studio-panel studio-expense-total" aria-labelledby="studio-expense-total-title"><div className="studio-panel-head"><div><h2 id="studio-expense-total-title">Total des dépenses</h2></div><label><span className="sr-only">Période des dépenses</span><select value={expensePeriod} onChange={event => setExpensePeriod(event.target.value as RevenuePeriod)}>{revenuePeriods.map(period => <option key={period.key} value={period.key}>{period.label}</option>)}</select></label></div><div className="studio-revenue-body"><strong>{money(periodExpenses.total)}</strong><p>{periodExpenses.count ? plural(periodExpenses.count, 'dépense') : 'Aucune dépense'} du {shortDate(periodExpenses.from)} au {shortDate(periodExpenses.to)}, payées ou non. Les dépenses sans date ne sont pas comptées.</p></div></section>}<div className="studio-panel studio-list" id="studio-record-list">{visible.length ? visible.map(item => item.problem ? <div className="studio-list-row studio-problem-row" key={item.id}><div className="studio-list-main"><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : item.kind === 'project' ? <FolderKanban size={17}/> : item.kind === 'gain' ? <TrendingUp size={17}/> : <ReceiptText size={17}/>}</span><span><strong>{item.kind === 'invoice' ? [item.data.invoiceNumber || 'Numéro à définir', item.data.client].filter(Boolean).join(' ') : item.data.name || 'Fichier à corriger'}</strong><small>À corriger dans Google Drive</small></span></div><div className="studio-problem"><p role="status">{item.problem}</p>{item.driveUrl && <a href={item.driveUrl} target="_blank" rel="noreferrer">Ouvrir dans Google Drive ↗</a>}</div></div> : <div className={item.kind === 'invoice' ? 'studio-list-row studio-invoice-row' : 'studio-list-row'} data-record={item.id} key={item.id}><button className="studio-list-main" disabled={item.creating} onClick={() => openRecord(item)}><span className="studio-project-icon">{item.kind === 'contact' ? <Users size={17}/> : item.kind === 'project' ? <FolderKanban size={17}/> : item.kind === 'gain' ? <TrendingUp size={17}/> : <ReceiptText size={17}/>}</span><span>{item.kind === 'invoice' ? <><strong className="studio-invoice-title"><span>{item.data.invoiceNumber || 'Numéro à définir'}</span>{' '}<span>{item.data.client || 'Client à préciser'}</span></strong><small>{isCredit(item.data) ? `${isPartialCredit(item.data) ? 'Avoir partiel sur' : 'Annule'} ${item.data.creditsInvoiceNumber}` : item.data.name}{item.data.deductsCreditNumber && ` · ${money(cents(item.data.amount))} moins l’avoir ${item.data.deductsCreditNumber}`}{item.data.replacesInvoiceNumber && ` · Rectifie ${item.data.replacesInvoiceNumber}`}{item.data.issueDate && <> · <time dateTime={item.data.issueDate}>{shortDate(item.data.issueDate)}</time></>}{item.data.issuedAt && !replacements.has(item.id) && item.data.declared === 'yes' && (collectionState(item.data, today) === 'paid' ? item.data.paidAt && <> · payée le <time dateTime={item.data.paidAt}>{shortDate(item.data.paidAt)}</time></> : item.data.dueDate && <> · échéance <time dateTime={item.data.dueDate}>{shortDate(item.data.dueDate)}</time></>)}</small></> : item.kind === 'expense' ? <><strong>{item.data.name}</strong><small>{item.data.date ? <time dateTime={item.data.date}>{shortDate(item.data.date)}</time> : 'Sans date'}{[item.data.category, item.data.paymentMode, item.data.status].filter(Boolean).map(part => ` · ${part}`).join('')}</small></> : item.kind === 'gain' ? <><strong>{item.data.name}</strong><small>{[projectNames.get(item.data.projectId) || 'Projet à choisir', ...(item.data.type === extraType ? [item.data.startedAt && shortDate(item.data.startedAt)] : [item.data.type, item.data.state])].filter(Boolean).join(' · ')}</small></> : <><strong>{item.data.name}</strong><small>{item.data.next || item.data.client || item.data.company || item.data.category || (item.data.nextDate ? '' : 'Aucun détail')}{item.data.nextDate && <>{item.data.next ? ' · ' : ''}<time dateTime={item.data.nextDate} className={isDue(item.data.nextDate, today) ? 'studio-next-late' : undefined}>pour le {shortDate(item.data.nextDate)}</time></>}</small></>}</span></button><span className="studio-row-amount">{item.kind === 'gain' ? gainAmount(item) : item.kind === 'invoice' ? invoiceAmount(item) : item.data.amount ? money(cents(item.data.amount)) : ''}</span>{item.kind === 'invoice' && (item.data.issuedAt && !replacements.has(item.id) && item.data.declared !== 'yes' && !isCredit(item.data) ? <span className="studio-tag">Hors déclaration</span> : <span aria-hidden="true"/>)}{replacements.has(item.id)
      ? <span className="studio-tag">Remplacée par {replacements.get(item.id)?.data.invoiceNumber}</span>
      : isCredit(item.data) && !item.creating ? <span className="studio-tag">{creditTag(item)}</span>
      : collectionState(item.data, today) === 'settled' ? <span className="studio-tag">Soldée</span>
      : item.kind === 'invoice' && item.data.issuedAt
      ? <select className="studio-payment-status" aria-label={`Paiement : ${item.data.invoiceNumber || item.data.name}`} disabled={rewritingIds.has(item.id)}
          value={item.data.unsent === 'yes' ? 'unsent' : item.data.paymentUnconfirmed === 'yes' ? 'unknown' : paymentStatus(item.data.status)}
          onChange={event => event.target.value === 'Payé' ? setPaying({ id: item.id, day: proposedPaidAt(item.data, today), method: invoicePaymentMethod(item.data) }) : updateInvoiceTracking(item, 'payment', event.target.value)}>
          {item.data.unsent === 'yes' && <option value="unsent" disabled>Non envoyée</option>}
          {item.data.paymentUnconfirmed === 'yes' && <option value="unknown" disabled>Paiement à confirmer</option>}
          {/* What a credit note forbids is not offered: its invoice stays paid, and one that it covers entirely is never paid. */}
          <option value="Non payé" disabled={creditsOn(item.id, counted).length > 0}>{item.data.unsent === 'yes' ? 'Envoyée, non payée' : 'Non payé'}</option><option value="Payé" disabled={!!item.data.deductsCreditId && dueCents(item.data) === 0}>Payé</option>
        </select>
      : item.creating ? <span className="studio-tag">Création en cours…</span>
      : item.kind === 'gain' ? <span className="studio-tag" data-value={gainFacts.get(item.id)?.standing === 'counted' ? 'green' : undefined}>{standingLabels[gainFacts.get(item.id)?.standing || 'incomplete']}</span>
      : <span className="studio-tag">{item.kind === 'invoice' ? paymentStatus(item.data.status) : item.data.status || 'À préciser'}</span>}
    {paying?.id === item.id && <InvoicePaymentForm payment={paying} onEdit={payment => setPaying({ ...payment, id: item.id })} earliest={item.data.issueDate} today={today}
      onConfirm={() => { setPaying(null); updateInvoiceTracking(item, 'payment', 'Payé', paying.day, paying.method); }} onCancel={() => setPaying(null)}/>}
    <span className="studio-row-extra">{item.kind === 'invoice' && !replacements.has(item.id) && collectionState(item.data, today) === 'late' && <span className="studio-tag studio-tag-late">En retard · {plural(daysLate(item.data.dueDate, today), 'jour')}{lastReminder(item.data) && ` · relancée le ${shortDate(lastReminder(item.data))}`}</span>}{item.kind === 'invoice' && !replacements.has(item.id) && collectionState(item.data, today) === 'late' && <InvoiceReminder data={item.data} today={today} label={invoiceLabel(item, records)} onNote={day => noteReminder(item, day)}/>}{item.kind === 'invoice' && item.data.numberConflict === 'yes' && <span className="studio-tag">Numéro en doublon</span>}{item.pdfMissing && <><span className="studio-tag studio-tag-late">PDF absent de Google Drive</span><button type="button" className="studio-secondary" onClick={() => sendPdfAgain(item)} disabled={savingIds.has(item.id)}>Envoyer le PDF vers Google Drive</button></>}{!item.creating && (!item.data.issuedAt || deletable.has(item.id)) && !replacements.has(item.id) && <button className="studio-delete" onClick={() => remove(item)} aria-label={`Supprimer ${item.kind === 'invoice' && item.data.invoiceNumber ? `${isCredit(item.data) ? 'l’avoir' : 'la facture'} ${item.data.invoiceNumber}` : item.data.name}`}>Supprimer</button>}</span></div>) : <div className="studio-empty">{query ? 'Aucun résultat pour cette recherche.' : section === 'invoice' && invoiceFilter !== 'all' ? 'Aucune facture dans ce filtre.' : section === 'project' && projectFilter !== 'all' && projects.length ? 'Aucun projet dans ce filtre.' : `${section === 'invoice' || section === 'expense' ? 'Aucune' : 'Aucun'} ${forms[section].singular} pour le moment.`}</div>}</div>{section === 'invoice' && visible.length < matched.length && <div className="studio-load-more"><button type="button" aria-controls="studio-record-list" onClick={()=>setInvoiceLimit(n=>n+invoicePage)}>Voir plus</button></div>}</>}
    </div></main>
    <div className="studio-toasts">
      <div role="alert">{notices.map(failure => { const { job, reason } = failure; return <div className="studio-toast" key={`${job.id}:${job.action}:${job.action === 'send' || job.action === 'reminder' ? job.value : ''}`}>
        <p><strong>{job.label} : {failureTitle(job)}</strong>{reason}</p>
        {holdsTyping(job)
          ? <button type="button" disabled={dialogOpen} onClick={() => reopenFailure(failure)}>Rouvrir</button>
          : <button type="button" disabled={(editing?.id === job.id && dirty) || (typing && view?.id === job.id)} onClick={() => queueJob(job)}>Réessayer</button>}
        <button type="button" aria-label={`Fermer l’erreur de ${job.label}`} onClick={() => closeFailure(job)}><X size={17}/></button>
      </div>; })}</div>
      {createdInvoice && <div className="studio-toast studio-toast-done">
        <p role="status"><strong>{createdInvoice.data.invoiceNumber} {createdInvoice.data.historical === 'yes' ? 'importée' : createdInvoice.data.unsent === 'yes' ? `créé${createdEnding}, à transmettre au client` : `marqué${createdEnding} comme envoyé${createdEnding}`}</strong>{createdInvoice.data.pdfFileId && 'PDF enregistré dans Google Drive.'}</p>
        <button type="button" disabled={pdfBusy} onClick={() => void downloadInvoice(createdInvoice).then(setError)}>{pdfBusy ? 'Préparation…' : 'Télécharger'}</button>
        <button type="button" aria-label="Fermer la confirmation" onClick={() => setCreatedId(null)}><X size={17}/></button>
      </div>}
      <p className="studio-saving" role="status">{savingIds.size > 0 && `${plural(savingIds.size, 'fiche')} en cours d’enregistrement…`}</p>
    </div>
    {editing && <div className="studio-modal-backdrop" onClick={event => {
      if (event.target === event.currentTarget) closeEditor();
    }}>
      <div ref={dialogRef} className="studio-modal" role="dialog" aria-modal="true" aria-labelledby="studio-modal-title">
        <div className="studio-modal-head">
          <h2 id="studio-modal-title">{editing.id && editing.data.name?.trim() ? editing.data.name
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
          <fieldset className="studio-modal-fields" disabled={confirmClose}>
            {editing.kind === 'gain'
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
            {editing.kind === 'contact' && editing.id && <ContactInvoices invoices={contactInvoices(invoiceItems, editing.id)} today={today} disabled={dirty} onNew={() => openInvoice({ page: 'new', contactId: editing.id })}/>}
          </fieldset>
          {formError && !formError.field && <p className="studio-error studio-form-error" role="alert" tabIndex={-1}>{formError.message}</p>}
          <div className="studio-modal-actions">
            {confirmClose ? <>
              <p className="studio-discard-message" role="alert">Fermer et perdre les modifications de ce formulaire ?</p>
              <button type="button" onClick={discardEditor}>Fermer sans enregistrer</button>
              <button type="button" className="studio-primary studio-keep-editing" onClick={keepEditing}>Continuer la saisie</button>
            </> : <>
            <button type="button" onClick={closeEditor}>Annuler</button>
            <button type="submit" className="studio-primary">Enregistrer</button>
            </>}
          </div>
        </form>
      </div>
    </div>}
  </div>;
}
