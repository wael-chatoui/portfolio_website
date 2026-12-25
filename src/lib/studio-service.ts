import { randomUUID } from 'node:crypto';
import { clean, kinds, type Kind } from './studio';
import { billingProfileId } from './studio-profile';
import { nameKey, safeFileName } from './studio-format';
import { invoiceIssueProblem, invoiceNumberKey, invoiceNumberParts, invoicePartiesProblem, invoicePdfFilename, parisDate, deletableInvoiceId, rewoundSequence, validInvoiceDate, invoiceReplacementLinksProblem, invoiceReplacementProblem, invoiceSendDates, invoiceSendUpdate, isCredit } from './studio-invoice-policy';
import { invoiceCents, invoicePaid, nextPaidAt } from './studio-collection';
import { correctionLock, creditAmountProblem, creditLeft, creditLinksHold, creditLock, creditProblem, creditsOn, deductedBy, deductionProblem, deletableCreditId, newCredit, unreadableCredit } from './studio-credit';
import { newExpenseProblem } from './studio-expense';
import { invoiceDigest, modifiedAfterSendProblem, withIssuedDigest } from './studio-invoice-digest';
import { currentSequence, lastInvoiceNumber, missingInvoiceNumbers, mustGiveUp, nextCreditNumber, nextInvoiceNumber, usedNumberKeys, type NumberSources, type NumberedFile } from './studio-numbering';
import { projectGainsSection, projectRollup } from './studio-project-rollup';
import { gainAncestors, gainProblem } from './studio-gains';
import { ConflictError, StoreError, createMutex, maxPdfBytes, readOnlyMessage, sha256Hex, type Entry, type PdfInfo, type StudioStore } from './studio-store';

// What the studio routes do, on a StudioStore. Server side only. Each function answers { status, body } and never throws:
// the routes only check the session and the origin, then send the answer.

export type Result = { status: number; body: Record<string, unknown> };
export type ServiceOptions = {
  /** Pause before the duplicate check that follows the creation of a numbered invoice (ms). */
  wait?: (ms: number) => Promise<void>;
  /** What the page that made a PDF knows how to print. 2: credit notes. */
  pdfVersion?: number;
  /** Link to the file in the storage, for the records that live in Drive. */
  driveUrl?: (entry: Entry) => string | undefined;
};
export type PublicRecord = { id: string; kind: Kind; data: Record<string, string>; updated_at: string; created_at: string; base: string; problem?: string; warnings?: string[]; driveUrl?: string; pdfMissing?: boolean };

export const maxBackupBytes = 4_000_000;
export const maxInvoicePdfBytes = 2_000_000;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uuidLoose = /^[0-9a-f-]{36}$/i;
const isoStamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const generic = 'Enregistrement impossible. Réessaie.';

class Reject extends Error {
  constructor(readonly status: number, readonly body: Record<string, unknown>) { super(String(body.error ?? '')); }
}
const reject = (status: number, error: string, field?: string): never => { throw new Reject(status, field ? { field, error } : { error }); };
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const ok = (body: Record<string, unknown>, status = 200): Result => ({ status, body });

// One writer at a time per store object. A store object lives for one request, so this does not serialize requests between them:
// what protects a record from a concurrent edit is the token comparison done by the backend right before each write.
const locks = new WeakMap<StudioStore, ReturnType<typeof createMutex>>();
function exclusive(store: StudioStore, task: () => Promise<Result>): Promise<Result> {
  let lock = locks.get(store);
  if (!lock) { lock = createMutex(); locks.set(store, lock); }
  return lock(task).catch(failure);
}
function failure(error: unknown): Result {
  if (error instanceof Reject) return { status: error.status, body: error.body };
  if (error instanceof StoreError && error.status < 500) return { status: error.status, body: { error: error.message } };
  return { status: 503, body: { error: generic } };
}
/** A read that answers with a message instead of throwing: [value, null] or [null, failure]. */
async function attempt<T>(task: () => Promise<T>, message: string): Promise<[T, null] | [null, Result]> {
  try { return [await task(), null]; } catch (error) { return [null, error instanceof StoreError && error.status < 500 ? { status: error.status, body: { error: error.message } } : { status: 503, body: { error: message } }]; }
}

// ---------- Shared pieces ----------

const recordKinds = new Set<string>(kinds);
const isRecord = (entry: Entry): entry is Entry & { kind: Kind } => recordKinds.has(entry.kind);
const iso = (value: string, fallback = new Date(0).toISOString()) => { const time = Date.parse(value); return Number.isFinite(time) ? new Date(time).toISOString() : fallback; };
const sameSeries = (a: string, b: string) => a.toUpperCase().replace(/[^A-Z0-9]/g, '') === b.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function toRecord(entry: Entry & { kind: Kind }, options: ServiceOptions = {}): PublicRecord {
  const data = { ...entry.data }; delete data.sourcePdf;
  const driveUrl = options.driveUrl?.(entry);
  // An issued invoice whose PDF is not in Google Drive (or, while unsent, was not made from its current content): the page offers to send it.
  const issued = entry.kind === 'invoice' && !!data.issuedAt && data.historical !== 'yes' && !entry.problem;
  const pdfMissing = issued && (data.unsent === 'yes' ? !(data.pdfFileId && data.pdfDigest === invoiceDigest(data)) : !data.pdfFileId);
  return { id: entry.id, kind: entry.kind, data, updated_at: entry.updatedAt, created_at: entry.createdAt, base: entry.token, ...(entry.problem ? { problem: entry.problem } : {}), ...(entry.warnings?.length ? { warnings: entry.warnings } : {}), ...(driveUrl ? { driveUrl } : {}), ...(pdfMissing ? { pdfMissing } : {}) };
}
const saved = (entry: Entry, options: ServiceOptions, extra: Record<string, unknown> = {}): Result => ok({ id: entry.id, record: toRecord(entry as Entry & { kind: Kind }, options), base: entry.token, ...extra });

/** A file that cannot be read keeps its number: it may be a created invoice. */
const carriesNumber = (entry: Entry) => entry.kind === 'invoice' && !!entry.data.invoiceNumber && (!!entry.data.issuedAt || !!entry.problem);
function numberSources(entries: Entry[], pdfs: PdfInfo[], profile: Record<string, string> | undefined, except = ''): NumberSources {
  return {
    sequence: profile?.invoiceSequence, lastNumber: profile?.invoiceLastNumber,
    recordNumbers: entries.filter(entry => carriesNumber(entry) && entry.id !== except).map(entry => entry.data.invoiceNumber),
    pdfNames: pdfs.map(pdf => pdf.name),
  };
}
const profileOf = (entries: Entry[]) => entries.find(entry => entry.kind === 'profile');

/** The folder of Factures that holds the PDFs of a client: the contact's driveFolder, else a folder with the same name, else the name. */
export function clientFolder(data: Record<string, string>, entries: Entry[], pdfs: PdfInfo[]): string {
  const contact = data.clientId ? entries.find(entry => entry.kind === 'contact' && entry.id === data.clientId.toLowerCase()) : undefined;
  const wanted = safeFileName(contact?.data.driveFolder || data.client || contact?.data.name || 'Sans client');
  return pdfs.find(pdf => nameKey(pdf.folder) === nameKey(wanted))?.folder || wanted;
}

function projectComputed(id: string, entries: Entry[], workedDays: string): string {
  return projectGainsSection(projectRollup(id, entries.filter(entry => entry.kind === 'invoice'), workedDays));
}

// ---------- Reading ----------

async function overview(store: StudioStore, entries: Entry[], options: ServiceOptions) {
  const records = entries.filter(isRecord).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id)).map(entry => toRecord(entry, options));
  let missingInvoices: string[] = []; let next: string | null = null;
  try {
    const sources = numberSources(entries, await store.pdfNames(), profileOf(entries)?.data);
    missingInvoices = missingInvoiceNumbers(sources); next = nextInvoiceNumber(sources);
  } catch { /* The PDF listing is best effort: without it the next number is unknown. */ }
  return { records, missingInvoices, nextInvoiceNumber: next };
}

export async function listRecords(store: StudioStore, options: ServiceOptions = {}): Promise<Result> {
  const [entries, failed] = await attempt(() => store.list(), 'Impossible de charger les données. Vérifie la connexion à Google Drive.');
  if (!entries) return failed;
  return ok(await overview(store, entries, options));
}

export async function listPdfs(store: StudioStore): Promise<Result> {
  const [loaded, failed] = await attempt(async () => ({ entries: await store.list(), pdfs: await store.pdfNames() }), 'Impossible de lire les PDF de Google Drive.');
  if (!loaded) return failed;
  const { entries, pdfs } = loaded;
  const invoices = entries.filter(entry => entry.kind === 'invoice');
  const sources = numberSources(entries, pdfs, profileOf(entries)?.data);
  return ok({
    pdfs: pdfs.map(pdf => ({
      name: pdf.name, folder: pdf.folder, ...(pdf.sha256 ? { sha256: pdf.sha256 } : {}),
      invoiceId: invoices.find(entry => entry.data.pdfFileId === pdf.fileId || (pdf.sha256 && (entry.data.pdfSha256 === pdf.sha256 || entry.data.sourceSha256 === pdf.sha256)))?.id || null,
    })).sort((a, b) => a.folder.localeCompare(b.folder) || a.name.localeCompare(b.name)),
    missingInvoices: missingInvoiceNumbers(sources), nextInvoiceNumber: nextInvoiceNumber(sources),
  });
}

export async function readOriginal(store: StudioStore, id: string): Promise<{ status: 200; bytes: Uint8Array; filename: string } | Result> {
  if (!uuidLoose.test(id)) return { status: 400, body: { error: 'Identifiant invalide.' } };
  const [found, failed] = await attempt(async () => {
    const entry = await store.get(id);
    if (!entry || entry.kind !== 'invoice' || !entry.data.pdfFileId) return null;
    return { bytes: await store.readPdf(entry.data.pdfFileId), filename: invoicePdfFilename(entry.data.invoiceNumber) };
  }, 'Téléchargement impossible.');
  if (failed) return failed;
  if (!found) return { status: 404, body: { error: 'Original introuvable.' } };
  return { status: 200, ...found };
}

// ---------- Billing profile ----------

export async function getProfile(store: StudioStore): Promise<Result> {
  const [found, failed] = await attempt(async () => profileOf(await store.list()) || null, 'Impossible de charger tes coordonnées.');
  if (failed) return failed;
  const profile = found;
  return ok({ profile: profile ? profile.data : null, base: profile ? profile.token : null, ...(profile?.problem ? { problem: profile.problem } : {}) });
}

export function saveProfile(store: StudioStore, body: unknown): Promise<Result> {
  return exclusive(store, async () => {
    const input = isObject(body) ? body : {};
    const data = clean('contact', { ...input, role: 'billing-profile' });
    if (!data || (data.invoiceSequence && !/^\d{1,8}$/.test(data.invoiceSequence))) return reject(400, 'Vérifie les coordonnées et le dernier numéro saisi.');
    const base = typeof input.base === 'string' ? input.base : '';
    const entries = await store.list();
    const existing = profileOf(entries);
    if (!existing) {
      const created = await store.create('profile', data);
      return ok({ ok: true, profile: created.data, base: created.token });
    }
    if (!base || base !== existing.token) throw new ConflictError();
    if (existing.problem) return reject(422, readOnlyMessage);
    const previous = existing.data.invoiceSequence || '';
    // Raising the counter by hand would skip numbers. It is only a starting point, until there is an invoice.
    if (Number(data.invoiceSequence || 0) > Number(previous || 0) && entries.some(entry => entry.kind === 'invoice' && entry.data.issuedAt)) return reject(400, 'Le dernier numéro ne se change plus : la prochaine facture suit la dernière. Pour une facture faite ailleurs, importe-la.', 'invoiceSequence');
    data.invoiceLastNumber = existing.data.invoiceLastNumber || '';
    if (data.invoiceSequence && Number(data.invoiceSequence) > Number(previous || 0)) data.invoiceLastNumber = '';
    if (previous && (!data.invoiceSequence || Number(data.invoiceSequence) < Number(previous))) data.invoiceSequence = previous;
    const updated = await store.update({ ...existing, data }, base);
    return ok({ ok: true, profile: updated.data, base: updated.token });
  });
}

// ---------- Records ----------

type Invoice = Record<string, string>;
/** Marking an invoice as sent freezes its content: the PDF in Google Drive must exist and have been made from exactly this content. */
function seal(before: Invoice, after: Invoice): Invoice {
  if (!(after.issuedAt && after.unsent !== 'yes' && before.unsent === 'yes')) return after;
  if (after.historical !== 'yes' && !(after.pdfFileId && after.pdfDigest === invoiceDigest(after))) return reject(409, 'Le PDF à jour n’est pas dans Google Drive. Envoie-le d’abord (bouton « Envoyer le PDF vers Google Drive »), puis marque la facture comme envoyée.');
  return withIssuedDigest(after);
}

async function updateProfileNumbering(store: StudioStore, sequence: number, last: string): Promise<void> {
  // Best effort: the next issue takes the highest number of every source, so a missed write heals itself.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const entry = profileOf(await store.list());
      if (!entry || entry.problem) return;
      const current = Number(entry.data.invoiceSequence || 0);
      const data = { ...entry.data, invoiceSequence: String(Math.max(current, sequence)), invoiceLastNumber: current > sequence ? entry.data.invoiceLastNumber || last : last };
      await store.update({ ...entry, data }, entry.token);
      return;
    } catch (error) { if (!(error instanceof ConflictError)) return; }
  }
}

/** The links of a credit note, and of an invoice that deducts one: written by this service only, never taken from a form. */
const creditLinks = (from: Record<string, string>) => Object.fromEntries(['creditsInvoiceId', 'creditsInvoiceNumber', 'creditsInvoiceDate', 'deductsCreditId', 'deductsCreditNumber', 'deductsCreditDate', 'deductedAmount'].map(field => [field, from[field] || '']));

export function saveRecord(store: StudioStore, rawBody: unknown, options: ServiceOptions = {}): Promise<Result> {
  return exclusive(store, async () => {
    if (!isObject(rawBody)) return reject(400, 'Requête invalide.');
    const body = rawBody;
    const kind = body.kind as Kind;
    if (!kinds.includes(kind)) return reject(400, 'Type inconnu.');
    const bodyData = isObject(body.data) ? body.data : null;
    const submitted = kind === 'invoice' && bodyData
      ? { ...bodyData, replacesInvoiceId: body.id && body.issue !== true ? '' : bodyData.replacesInvoiceId,
        ...(body.issue === true && bodyData.replacesInvoiceId ? { invoiceNumber: '' } : {}),
        replacesInvoiceNumber: '', replacesInvoiceDate: '', replacesInvoiceDueDate: '', ...creditLinks({}) } : body.data;
    const data = clean(kind, submitted);
    if (!data || !bodyData) return reject(400, 'Vérifie le nom et les champs saisis.');
    const paymentOnly = body.update === 'payment';
    const sendOnly = body.update === 'send';
    const metaOnly = body.update === 'meta';
    const deductOnly = body.update === 'deduct';
    if ((sendOnly || metaOnly || deductOnly) && (kind !== 'invoice' || !body.id)) return reject(400, 'Choisis une facture déjà créée.');
    if (paymentOnly && (kind !== 'invoice' || !body.id || !['Payé', 'Non payé'].includes(data.status))) return reject(400, 'Choisis un état de paiement valide.');
    if (body.id !== undefined && body.id !== null && body.id !== '' && typeof body.id !== 'string') return reject(400, 'Identifiant invalide.');
    // The page chooses the id of what it creates: a creation sent twice, because its answer was lost, gives back the first file.
    if (body.newId !== undefined && (body.id || typeof body.newId !== 'string' || !uuid.test(body.newId))) return reject(400, 'Identifiant invalide.');
    const newId = typeof body.newId === 'string' ? body.newId.toLowerCase() : '';
    const id = typeof body.id === 'string' && body.id ? body.id.toLowerCase() : newId || randomUUID();
    if (id === billingProfileId || data.role === 'billing-profile') return reject(400, 'Élément réservé.');
    if (!uuid.test(id)) return reject(400, 'Identifiant invalide.');
    const base = typeof body.base === 'string' ? body.base : '';

    const entries = await store.list();
    const existing = body.id ? entries.find(entry => entry.id === id) : undefined;
    if (body.id) {
      if (!existing || existing.kind !== kind) return reject(404, 'Élément introuvable.');
      if (!base) return reject(400, 'Recharge le Studio avant d’enregistrer.');
      if (base !== existing.token) throw new ConflictError();
      if (existing.problem) return reject(422, readOnlyMessage);
    }
    const twin = newId ? entries.find(entry => entry.id === newId) : undefined;
    if (twin) return twin.kind === kind ? saved(twin, options) : reject(400, 'Identifiant invalide.');
    if (kind === 'expense' && !existing) { const problem = newExpenseProblem(data); if (problem) return reject(400, problem.message); }
    const projects = entries.filter(entry => entry.kind === 'project');
    if (kind === 'invoice' && data.projectId && data.projectId !== (existing?.data.projectId || '') && !projects.some(entry => entry.id === data.projectId)) return reject(400, 'Projet introuvable.', 'projectId');

    if (kind === 'gain') {
      const problem = gainProblem(data);
      if (problem) return reject(400, problem.message, problem.field);
      if (!projects.some(entry => entry.id === data.projectId)) return reject(400, 'Projet introuvable.', 'projectId');
      if (data.includedIn) {
        const gains = new Map(entries.filter(entry => entry.kind === 'gain').map(entry => [entry.id, entry as { id: string; data: Record<string, string> }]));
        if (gains.get(data.includedIn)?.data.projectId !== data.projectId) return reject(400, 'Choisis un gain du même projet.', 'includedIn');
        if (gainAncestors(id, gains.set(id, { id, data })) === null) return reject(400, 'Ces deux gains se contiennent l’un l’autre : retire un des deux liens.', 'includedIn');
      }
    }
    if (kind !== 'invoice') {
      const computed = kind === 'project' ? projectComputed(id, entries, data.workedDays) : undefined;
      const entry = existing ? await store.update({ ...existing, data }, base, { computed }) : await store.create(kind, data, { id, computed });
      return saved(entry, options);
    }
    return saveInvoice({ store, options, entries, existing, id, base, body, bodyData, data, paymentOnly, sendOnly, metaOnly, deductOnly });
  });
}

type InvoiceContext = {
  store: StudioStore; options: ServiceOptions; entries: Entry[]; existing: Entry | undefined; id: string; base: string;
  body: Record<string, unknown>; bodyData: Record<string, unknown>; data: Invoice; paymentOnly: boolean; sendOnly: boolean; metaOnly: boolean; deductOnly: boolean;
};

async function saveInvoice(c: InvoiceContext): Promise<Result> {
  const { store, options, entries, existing, id, base, body, bodyData, data } = c;
  const previous = existing?.data;
  const invoices = entries.filter(entry => entry.kind === 'invoice');
  const profileEntry = profileOf(entries);
  const profile = profileEntry?.data;
  const persist = async (updated: Invoice) => saved(await store.update({ ...existing!, data: updated }, base), options);
  const successor = invoices.find(entry => entry.data.issuedAt && entry.data.replacesInvoiceId === id);
  if (!previous && typeof bodyData.creditsInvoiceId === 'string' && bodyData.creditsInvoiceId) return issueCredit(c);
  if (previous && isCredit(previous)) {
    if (c.paymentOnly) return persist({ ...previous, ...refund(id, previous, data, invoices) });
    if (!c.sendOnly) return reject(409, 'Un avoir ne se modifie pas. S’il n’a jamais été envoyé, supprime-le et refais-le.');
  }
  if (c.deductOnly) {
    if (!previous!.issuedAt || previous!.unsent !== 'yes') return reject(409, 'Cette facture a été envoyée : on ne peut plus en déduire un avoir.');
    const credit = body.creditId ? invoices.find(entry => entry.id === String(body.creditId).toLowerCase()) : undefined;
    const problem = body.creditId ? deductionProblem({ id, data: previous! }, credit, invoices) : null;
    if (problem) return reject(409, problem);
    return persist({ ...previous!, ...creditLinks(credit ? { deductsCreditId: credit.id, deductsCreditNumber: credit.data.invoiceNumber, deductsCreditDate: credit.data.issueDate, deductedAmount: credit.data.amount } : {}) });
  }

  // Only the project link and the notes: they are not part of what was sent, so they stay editable on a sent invoice.
  if (c.metaOnly) {
    if (!previous!.issuedAt) return reject(409, 'Crée d’abord cette facture.');
    const updated = { ...previous! };
    if (Object.hasOwn(bodyData, 'projectId')) updated.projectId = data.projectId;
    if (Object.hasOwn(bodyData, 'notes')) updated.notes = data.notes;
    // Reminders are not part of what was sent either. Only days up to today are accepted.
    if (Object.hasOwn(bodyData, 'reminderHistory')) {
      if (previous!.status === 'Payé' || previous!.historical === 'yes') return reject(409, 'Cette facture ne peut pas être relancée.', 'reminderHistory');
      const days: string[] = JSON.parse(data.reminderHistory || '[]');
      if (days.some(day => day > parisDate())) return reject(400, 'La date de relance ne peut pas être dans le futur.', 'reminderHistory');
      // Append only: a stale form cannot erase a reminder noted elsewhere.
      updated.reminderHistory = JSON.stringify([...new Set([...JSON.parse(previous!.reminderHistory || '[]'), ...days])].sort());
    }
    return persist(updated);
  }
  if (c.sendOnly) {
    const result = invoiceSendUpdate(previous!, body.sentOn, parisDate(), successor?.data.issueDate);
    if (!result.data) return reject(400, result.error || 'Date d’envoi invalide.', 'sentOn');
    const updated = seal(previous!, result.data);
    if (JSON.stringify(updated) === JSON.stringify(previous)) return saved(existing!, options);
    return persist(updated);
  }
  if (successor) return reject(409, 'Cette facture est remplacée. Seul son historique d’envoi peut être complété.');

  // References are always read from the original, never trusted from the submitted form.
  const replacementId = previous?.issuedAt ? previous.replacesInvoiceId || '' : data.replacesInvoiceId;
  data.replacesInvoiceId = replacementId;
  data.replacesInvoiceNumber = ''; data.replacesInvoiceDate = ''; data.replacesInvoiceDueDate = '';
  if (replacementId) {
    if (!uuidLoose.test(replacementId) || replacementId === id || data.historical === 'yes') return reject(400, 'Référence de facture originale invalide.', 'replacesInvoiceId');
    const original = invoices.find(entry => entry.id === replacementId)?.data;
    if (!original) return reject(404, 'Facture originale introuvable.', 'replacesInvoiceId');
    if (invoices.some(entry => entry.id !== id && entry.data.issuedAt && entry.data.replacesInvoiceId === replacementId)) return reject(409, 'Cette facture a déjà une rectificative.');
    if (!previous?.issuedAt && body.confirmUnpaid !== true) return reject(400, 'Confirme explicitement que la facture originale n’a reçu aucun règlement.', 'confirmUnpaid');
    // Metadata-only updates do not resubmit the issue date.
    const problem = invoiceReplacementProblem(original, previous?.issuedAt && body.update !== 'edit' ? previous : data);
    if (problem) return reject(400, problem, 'replacesInvoiceId');
    const replacementDate = previous?.issuedAt && body.update !== 'edit' ? previous.issueDate : data.issueDate;
    if (invoiceSendDates(original).some(day => day > replacementDate)) return reject(400, 'La rectificative ne peut pas précéder un envoi enregistré de l’original.', 'issueDate');
    data.replacesInvoiceNumber = original.invoiceNumber;
    data.replacesInvoiceDate = original.issueDate;
    data.replacesInvoiceDueDate = validInvoiceDate(original.dueDate) ? original.dueDate : '';
  }

  if (previous?.issuedAt && body.update === 'edit') {
    // An invoice that has not been sent yet stays editable; its number and creation stamp are kept.
    if (previous.unsent !== 'yes' || previous.historical === 'yes') return reject(409, 'Cette facture a été envoyée : elle ne peut plus être modifiée. Fais une facture rectificative.');
    const problem = invoiceIssueProblem(data);
    if (problem) return reject(400, problem.message, problem.field);
    const others = invoices.filter(entry => entry.id !== id && entry.data.issuedAt && entry.data.historical !== 'yes' && entry.data.issueDate && !isCredit(entry.data));
    const before = others.filter(entry => entry.data.issuedAt < previous.issuedAt).map(entry => entry.data.issueDate).sort().at(-1);
    const after = others.filter(entry => entry.data.issuedAt > previous.issuedAt).map(entry => entry.data.issueDate).sort()[0];
    if ((before && data.issueDate < before) || (after && data.issueDate > after)) return reject(400, 'La date doit respecter la chronologie des factures déjà enregistrées.', 'issueDate');
    const today = parisDate();
    const status = ['Payé', 'Non payé'].includes(data.status) ? data.status : 'Non payé';
    const stillUnsent = data.unsent === 'yes' && status !== 'Payé';
    if (data.paidAt > today) return reject(400, 'La date d’encaissement ne peut pas être dans le futur.', 'paidAt');
    const updated = seal(previous, {
      ...data, ...creditLinks(previous), invoiceNumber: previous.invoiceNumber, numberConflict: previous.numberConflict || '', issuedAt: previous.issuedAt,
      historical: '', sourcePdf: '', sourceName: '', sourceSha256: '', paymentUnconfirmed: '', status,
      paidAt: status === 'Payé' ? nextPaidAt(status, data.paidAt, previous.paidAt || '', today) : '',
      unsent: stillUnsent ? 'yes' : '', sentAt: previous.sentAt || (stillUnsent ? '' : today), sendHistory: previous.sendHistory || '', reminderHistory: previous.reminderHistory || '',
      pdfFileId: previous.pdfFileId || '', pdfSha256: previous.pdfSha256 || '', pdfDigest: previous.pdfDigest || '', issuedDigest: '',
    });
    const deduction = updated.deductsCreditId && deductionProblem({ id, data: updated }, invoices.find(entry => entry.id === updated.deductsCreditId), invoices);
    // The page hides the credit note while something is typed.
    if (deduction) return reject(409, `${deduction} Annule tes modifications, retire l’avoir ${updated.deductsCreditNumber}, puis recommence.`);
    const locked = creditLock(updated, []);
    if (locked) return reject(409, locked);
    return persist(updated);
  }

  if (previous?.issuedAt) {
    const declared = Object.hasOwn(bodyData, 'declared') ? data.declared : previous.declared || '';
    const status = ['Payé', 'Non payé'].includes(data.status) ? data.status : previous.status;
    // Tracking data like the payment day: editable after sending, not part of the invoice digest.
    const submittedMethod = Object.hasOwn(bodyData, 'paymentMethod') ? data.paymentMethod : previous.paymentMethod || '';
    const paymentMethod = status === 'Payé' ? submittedMethod : '';
    const language = previous.historical === 'yes' ? previous.language || 'fr' : data.language || previous.language || 'fr';
    const today = parisDate();
    const requestedPaidAt = Object.hasOwn(bodyData, 'paidAt') ? data.paidAt : '';
    if (requestedPaidAt > today) return reject(400, 'La date d’encaissement ne peut pas être dans le futur.', 'paidAt');
    const paymentChanged = status !== previous.status || previous.paymentUnconfirmed === 'yes' || !!requestedPaidAt;
    const paidAt = paymentChanged ? nextPaidAt(status, requestedPaidAt, previous.paidAt || '', today) : previous.paidAt || '';
    let updated: Invoice;
    if (c.paymentOnly) {
      // Choosing a payment state on an unsent invoice means it has now been sent.
      updated = seal(previous, { ...previous, status, paymentMethod, paymentUnconfirmed: '', paidAt, unsent: '', sentAt: previous.sentAt || (previous.unsent === 'yes' ? today : '') });
    } else if (body.update === 'declaration') {
      updated = { ...previous, declared };
    } else {
      const paymentUnconfirmed = Object.hasOwn(bodyData, 'paymentUnconfirmed')
        ? data.paymentUnconfirmed === 'yes' ? 'yes' : ''
        : previous.paymentUnconfirmed || '';
      updated = { ...previous, declared, language, status, paymentMethod, paymentUnconfirmed, paidAt: paymentUnconfirmed === 'yes' ? previous.paidAt || '' : paidAt };
      if (Object.hasOwn(bodyData, 'projectId')) updated.projectId = data.projectId;
      if (Object.hasOwn(bodyData, 'notes')) updated.notes = data.notes;
    }
    // Its credit note may be the one that cannot be read.
    const undone = invoicePaid(previous) && (!invoicePaid(updated) || (previous.declared === 'yes' && updated.declared !== 'yes'));
    const locked = creditLock(updated, creditsOn(id, invoices)) || (undone && unreadableCredit(invoices));
    if (locked) return reject(409, locked);
    return persist(updated);
  }
  if (c.paymentOnly) return reject(409, 'Crée d’abord cette facture.');

  return issueInvoice({ ...c, replacementId, profileEntry, profile });
}

/** Money given back to the client, or a mistake taken back. It does not say that the credit note was sent. */
function refund(id: string, credit: Invoice, asked: Invoice, invoices: Entry[]): Invoice {
  if (asked.status !== 'Payé') return { status: 'Non payé', paidAt: '', paymentMethod: '' };
  const user = deductedBy(id, invoices);
  if (user) return reject(409, `Cet avoir est déduit de ${user.data.invoiceNumber} : l’argent n’est pas à rendre.`);
  const original = invoices.find(entry => entry.id === credit.creditsInvoiceId)?.data;
  const received = original?.paidAt || credit.creditsInvoiceDate;
  if (!validInvoiceDate(asked.paidAt) || asked.paidAt < received || asked.paidAt > parisDate()) return reject(400, `Choisis un jour entre le ${received.split('-').reverse().join('/')}, date de l’encaissement, et aujourd’hui.`, 'paidAt');
  return { status: 'Payé', paidAt: asked.paidAt, paymentMethod: asked.paymentMethod };
}

/** Creates the file, then checks that nobody took the same number at the same moment: the oldest file keeps it. Null after three tries. */
async function createNumbered(store: StudioStore, options: ServiceOptions, id: string, first: string | null, sources: NumberSources, record: (number: string) => Invoice): Promise<Entry | null> {
  let number = first;
  for (let attempt = 0; attempt < 3 && number; attempt += 1) {
    const created = await store.create('invoice', record(number), { id });
    await (options.wait || ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))))(800);
    const files: NumberedFile[] = (await store.list()).filter(carriesNumber).map(entry => ({ id: entry.id, fileId: entry.fileId, number: entry.data.invoiceNumber, createdTime: entry.createdTime }));
    const mine = files.find(file => file.id === id);
    if (!mine || !mustGiveUp(mine, files)) return created;
    await store.trash(created, created.token);
    number = nextInvoiceNumber(sources, number);
  }
  return null;
}

/** Makes a credit note. The page only says on which invoice and how much: all the rest comes from the records. */
async function issueCredit({ store, options, entries, id, body, bodyData }: InvoiceContext): Promise<Result> {
  if (body.issue !== true) return reject(400, 'Recharge le Studio avant de créer un avoir.');
  const invoices = entries.filter(entry => entry.kind === 'invoice');
  const profile = profileOf(entries);
  if (!profile) return reject(400, 'Renseigne tes coordonnées de facturation.', 'seller');
  if (profile.problem) return reject(422, readOnlyMessage);
  const original = invoices.find(entry => entry.id === String(bodyData.creditsInvoiceId).toLowerCase());
  const problem = creditProblem(original, invoices);
  if (!original || problem) return reject(409, problem || 'Facture introuvable.');
  const cents = invoiceCents(typeof bodyData.amount === 'string' ? bodyData.amount : '');
  const wrong = creditAmountProblem(cents, creditLeft(original, invoices));
  if (cents === null || wrong) return reject(400, wrong || 'Vérifie le montant.', 'amount');
  const data = newCredit(original, profile.data, cents, parisDate(), entries.filter(entry => entry.kind === 'contact' && !entry.problem));
  const incomplete = invoicePartiesProblem(data);
  // The invoice was sent: only the contact can still be completed.
  if (incomplete?.field === 'clientAddress') return reject(400, `L’adresse du client manque sur ${original.data.invoiceNumber}. Écris-la dans la fiche contact de « ${data.client} » (crée-la au besoin), puis réessaie.`);
  if (incomplete) return reject(400, incomplete.message, incomplete.field);
  const sources = numberSources(entries, await store.pdfNames(), profile.data);
  const created = await createNumbered(store, options, id, nextCreditNumber(sources), sources, invoiceNumber => ({ ...data, invoiceNumber, issuedAt: new Date().toISOString(), unsent: 'yes' }));
  return created ? saved(created, options) : reject(409, 'Un autre numéro a été pris au même moment. Réessaie.');
}

async function issueInvoice(c: InvoiceContext & { replacementId: string; profileEntry: Entry | undefined; profile: Invoice | undefined }): Promise<Result> {
  const { store, options, entries, existing, id, body, data, replacementId, profileEntry, profile } = c;
  const historical = data.historical === 'yes';
  if (body.issue !== true) return reject(400, 'Recharge le Studio avant de créer une facture.');
  if (!profileEntry || !profile) return reject(400, 'Renseigne tes coordonnées de facturation.', 'seller');
  if (profileEntry.problem) return reject(422, readOnlyMessage);
  const others = entries.filter(entry => entry.kind === 'invoice' && entry.id !== id);
  const pdfs = await store.pdfNames();
  // An imported original ignores the PDF names: its own file may already sit in Drive.
  const sources = numberSources(entries, historical ? [] : pdfs, profile, id);
  const maxInv = currentSequence({ ...sources, pdfNames: pdfs.map(pdf => pdf.name) });
  let last = lastInvoiceNumber({ ...sources, pdfNames: pdfs.map(pdf => pdf.name) });
  const used = usedNumberKeys(sources);

  // Only an imported original says its number: a new invoice always takes the next one, whatever an old draft or an old tab sends.
  let number = historical ? data.invoiceNumber : '';
  if (historical && !number) return reject(400, 'Renseigne le numéro exact du PDF original.', 'invoiceNumber');
  if (number && !invoiceNumberParts(number)) return reject(400, 'Le numéro doit se terminer par des chiffres et contenir uniquement lettres, chiffres, points, tirets ou barres obliques.', 'invoiceNumber');
  if (!number) number = nextInvoiceNumber(sources, last) || '';
  if (!number) return reject(400, 'Numérotation indisponible.');
  const numberConflict = used.has(invoiceNumberKey(number));
  if (numberConflict && !(historical && data.numberConflict === 'yes')) return reject(409, 'Ce numéro de facture est déjà utilisé. Choisis un autre numéro.', 'invoiceNumber');
  data.numberConflict = numberConflict ? 'yes' : '';

  let sourceBytes: Uint8Array | null = null;
  if (historical) {
    if (!data.sourcePdf) return reject(400, 'Choisis le PDF original à importer.', 'sourcePdf');
    if (!validInvoiceDate(data.issueDate)) return reject(400, 'Vérifie la date de facture du PDF original.', 'issueDate');
    const bytes = Buffer.from(data.sourcePdf, 'base64');
    if (bytes.length > maxInvoicePdfBytes || !bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) return reject(400, 'Le fichier doit être un PDF de moins de 2 Mo.', 'sourcePdf');
    sourceBytes = bytes;
    data.sourceSha256 = sha256Hex(bytes);
    if (others.some(entry => entry.data.sourceSha256 === data.sourceSha256 || entry.data.pdfSha256 === data.sourceSha256)) return reject(409, 'Ce PDF original est déjà enregistré.', 'sourcePdf');
  } else {
    const problem = invoiceIssueProblem(data);
    if (problem) return reject(400, problem.message, problem.field);
    const latestDate = others.filter(entry => !isCredit(entry.data)).map(entry => entry.data.issueDate).filter(Boolean).sort().at(-1);
    if (latestDate && data.issueDate < latestDate) return reject(400, 'La date doit respecter la chronologie des factures déjà enregistrées.', 'issueDate');
    data.sourceName = ''; data.sourceSha256 = '';
  }
  data.sourcePdf = '';
  data.pdfFileId = ''; data.pdfSha256 = ''; data.pdfDigest = ''; data.issuedDigest = '';
  if (replacementId) { data.status = 'Non payé'; data.paidAt = ''; data.paymentUnconfirmed = ''; }
  data.issuedAt = new Date().toISOString();
  // New invoices start unsent and editable; imported originals were already sent.
  data.unsent = historical ? '' : 'yes';
  data.sentAt = ''; data.sendHistory = ''; data.reminderHistory = '';

  if (sourceBytes) {
    const folder = clientFolder(data, entries, pdfs);
    const name = invoicePdfFilename(number);
    let file;
    try { file = await store.savePdf(folder, name, sourceBytes); } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      file = await store.savePdf(folder, name.replace(/\.pdf$/, ` (${id.slice(0, 8)}).pdf`), sourceBytes);
    }
    data.pdfFileId = file.fileId; data.pdfSha256 = file.sha256;
  }

  const record = (invoiceNumber: string) => historical ? withIssuedDigest({ ...data, invoiceNumber }) : { ...data, invoiceNumber };
  const created = existing ? await store.update({ ...existing, data: record(number) }, c.base)
    : historical ? await store.create('invoice', record(number), { id })
    : await createNumbered(store, options, id, number, sources, record);
  if (!created) return reject(409, 'Un autre numéro a été pris au même moment. Réessaie.');
  const chosen = invoiceNumberParts(created.data.invoiceNumber)!;
  const currentLast = invoiceNumberParts(last);
  const inSeries = !!currentLast && sameSeries(chosen.prefix, currentLast.prefix);
  if (inSeries && chosen.number > currentLast!.number) last = created.data.invoiceNumber;
  const sequence = sameSeries(chosen.prefix, 'INV') ? Math.max(maxInv, chosen.number) : maxInv;
  await updateProfileNumbering(store, sequence, last);
  return saved(created, options);
}

export function deleteRecord(store: StudioStore, rawBody: unknown): Promise<Result> {
  return exclusive(store, async () => {
    const body = isObject(rawBody) ? rawBody : {};
    const id = typeof body.id === 'string' ? body.id.toLowerCase() : '';
    if (!uuidLoose.test(id)) return reject(400, 'Identifiant invalide.');
    const base = typeof body.base === 'string' ? body.base : '';
    const entries = await store.list();
    const entry = id === billingProfileId ? undefined : entries.find(item => item.id === id);
    if (!entry || !isRecord(entry)) return reject(404, 'Élément introuvable.');
    if (!base) return reject(400, 'Recharge le Studio avant de supprimer.');
    if (base !== entry.token) throw new ConflictError();
    if (entry.problem) return reject(422, readOnlyMessage);
    const invoices = entries.filter(item => item.kind === 'invoice').map(item => ({ id: item.id, data: item.data }));
    const issued = entry.kind === 'invoice' && !!entry.data.issuedAt;
    const credit = issued && isCredit(entry.data);
    if (credit && deletableCreditId(invoices) !== id) {
      const user = invoices.find(item => item.data.deductsCreditId === id);
      return reject(409, user ? `Cet avoir est déduit de ${user.data.invoiceNumber} : retire-le d’abord.` : 'Seul le dernier avoir, jamais envoyé ni remboursé, peut être supprimé.');
    }
    if (issued && !credit && (invoices.some(item => item.data.issuedAt && item.data.replacesInvoiceId === id) || deletableInvoiceId(invoices) !== id)) {
      return reject(409, 'Seule la dernière facture, jamais envoyée ni payée, peut être supprimée. Les autres sont conservées pour la numérotation.');
    }
    const kept = issued && !credit && correctionLock({ id, data: entry.data }, entries);
    if (kept) return reject(409, kept);
    await store.trash(entry, base);
    if (issued) {
      if (entry.data.pdfFileId) { try { await store.trashPdf(entry.data.pdfFileId); } catch { /* The record is already gone; the PDF can be removed in Drive. */ } }
      const profile = profileOf(entries);
      if (profile && !profile.problem && !credit) { try { await store.update({ ...profile, data: rewoundSequence(profile.data, entry.data.invoiceNumber) }, profile.token); } catch { /* Self-healing: numbers come from every source. */ } }
    }
    return ok({ ok: true });
  });
}

// ---------- Invoice PDF ----------

/** Stores the PDF the browser generated for an issued invoice and links it to the record. */
export function saveInvoicePdf(store: StudioStore, id: string, bytes: Uint8Array, options: ServiceOptions = {}): Promise<Result> {
  return exclusive(store, async () => {
    if (!uuidLoose.test(id)) return reject(400, 'Identifiant invalide.');
    if (bytes.length > maxInvoicePdfBytes || bytes.length > maxPdfBytes || Buffer.from(bytes.subarray(0, 5)).toString('latin1') !== '%PDF-') return reject(400, 'Le fichier doit être un PDF de moins de 2 Mo.');
    const entries = await store.list();
    const entry = entries.find(item => item.id === id.toLowerCase());
    if (!entry || entry.kind !== 'invoice') return reject(404, 'Facture introuvable.');
    if (!entry.data.issuedAt || entry.data.historical === 'yes') return reject(409, 'Crée d’abord cette facture.');
    if (entry.problem) return reject(422, readOnlyMessage);
    const data = entry.data;
    // A tab opened before the credit notes existed would print this document without them.
    if ((isCredit(data) || data.deductsCreditId) && (options.pdfVersion || 1) < 2) return reject(409, 'Recharge la page avant d’envoyer ce PDF.');
    const sha256 = sha256Hex(bytes);
    // The browser builds the PDF from the saved record, so it is made for exactly this content.
    const digest = invoiceDigest(data);
    if (data.pdfFileId && data.pdfSha256 === sha256) {
      if (data.pdfDigest === digest) return saved(entry, options, { pdfFileId: data.pdfFileId, pdfSha256: sha256 });
      return saved(await store.update({ ...entry, data: { ...data, pdfDigest: digest } }, entry.token), options, { pdfFileId: data.pdfFileId, pdfSha256: sha256 });
    }
    // After sending, the file is never overwritten.
    if (data.pdfFileId && data.unsent !== 'yes') return reject(409, 'Cette facture a été envoyée : son PDF ne peut plus être remplacé.');
    const pdfs = await store.pdfNames();
    const folder = clientFolder(data, entries, pdfs);
    // A PDF that is gone from Google Drive is simply made again; one that sits in another client's folder is moved to the right one.
    const current = data.pdfFileId ? pdfs.find(pdf => pdf.fileId === data.pdfFileId) : undefined;
    const moved = !!current && nameKey(current.folder) !== nameKey(folder);
    const replace = current && !moved ? { fileId: current.fileId, sha256: data.pdfSha256 || undefined } : undefined;
    const file = await store.savePdf(folder, invoicePdfFilename(data.invoiceNumber), bytes, replace);
    const existed = pdfs.some(pdf => pdf.fileId === file.fileId);
    const next = { ...data, pdfFileId: file.fileId, pdfSha256: file.sha256, pdfDigest: digest };
    let updated: Entry;
    try { updated = await store.update({ ...entry, data: next }, entry.token); } catch (error) {
      // Drive and the record must agree: a file created for nothing is removed; a replaced file is linked again with a fresh token.
      if (!existed) { try { await store.trashPdf(file.fileId); } catch { /* It can be removed by hand in Google Drive. */ } throw error; }
      const fresh = await store.get(entry.id).catch(() => null);
      if (!replace || !fresh || fresh.problem || fresh.data.pdfFileId !== data.pdfFileId) throw error;
      updated = await store.update({ ...fresh, data: { ...fresh.data, pdfFileId: file.fileId, pdfSha256: file.sha256, pdfDigest: digest } }, fresh.token);
    }
    if (moved && current && (!data.pdfSha256 || current.sha256 === data.pdfSha256)) { try { await store.trashPdf(current.fileId); } catch { /* The old copy can be removed by hand in Google Drive. */ } }
    return saved(updated, options, { pdfFileId: file.fileId, pdfSha256: file.sha256 });
  });
}

// ---------- Backup ----------

export async function exportBackup(store: StudioStore): Promise<Result> {
  const [entries, failed] = await attempt(() => store.list(), 'Sauvegarde impossible.');
  if (!entries) return failed;
  const usable = entries.filter(entry => !entry.problem || entry.problem === modifiedAfterSendProblem);
  const records = usable.map(entry => ({ id: entry.id, kind: entry.kind === 'profile' ? 'contact' : entry.kind, data: { ...entry.data, sourcePdf: undefined }, created_at: iso(entry.createdAt), updated_at: iso(entry.updatedAt) }));
  const unreadable = entries.length - usable.length;
  const body = { format: 'portfolio-studio-backup', version: 2, exportedAt: new Date().toISOString(), records, ...(unreadable ? { unreadable } : {}) };
  if (records.length > 5000 || Buffer.byteLength(JSON.stringify(body), 'utf8') > maxBackupBytes) return { status: 413, body: { error: 'Les données dépassent la capacité actuelle de sauvegarde.' } };
  return ok(body);
}

type Item = { id: string; kind: Kind; data: Record<string, string>; createdAt: string };

export function importBackup(store: StudioStore, raw: string): Promise<Result> {
  return exclusive(store, async () => {
    if (Buffer.byteLength(raw, 'utf8') > maxBackupBytes) return { status: 413, body: { error: 'Fichier trop volumineux.' } };
    let backup: unknown;
    try { backup = JSON.parse(raw); } catch { return reject(400, 'Fichier JSON invalide.'); }
    if (!isObject(backup)) return reject(400, 'Sauvegarde invalide.');
    if (backup.format !== 'portfolio-studio-backup' || (backup.version !== 1 && backup.version !== 2) || !Array.isArray(backup.records) || backup.records.length > 5000) return reject(400, 'Format de sauvegarde non reconnu.');
    const items: Item[] = [];
    const ids = new Set<string>();
    for (const record of backup.records) {
      if (!isObject(record)) return reject(400, 'Entrée de sauvegarde invalide.');
      if (typeof record.id !== 'string' || !uuid.test(record.id) || ids.has(record.id.toLowerCase()) || !kinds.includes(record.kind as Kind)) return reject(400, 'Identifiant ou type invalide dans la sauvegarde.');
      const data = clean(record.kind as Kind, record.data);
      if (!data) return reject(400, 'Données invalides dans la sauvegarde.');
      const validDate = (value: unknown): value is string => typeof value === 'string' && isoStamp.test(value) && Number.isFinite(Date.parse(value));
      if (!validDate(record.created_at) || !validDate(record.updated_at)) return reject(400, 'Date invalide dans la sauvegarde.');
      ids.add(record.id.toLowerCase()); items.push({ id: record.id.toLowerCase(), kind: record.kind as Kind, data, createdAt: record.created_at });
    }
    const entries = await store.list();
    const existingIds = new Set(entries.map(entry => entry.id));
    const restored = items.filter(item => !existingIds.has(item.id));
    const linkProblem = invoiceReplacementLinksProblem([...entries.filter(isRecord).map(entry => ({ id: entry.id, kind: entry.kind, data: entry.data })), ...restored]);
    if (linkProblem) return reject(409, linkProblem);
    if (!creditLinksHold([...entries.filter(isRecord).map(entry => ({ id: entry.id, kind: entry.kind as string, data: entry.data, problem: entry.problem })), ...restored])) return reject(409, 'Lien d’avoir invalide dans la sauvegarde. Aucun élément ajouté.');
    for (const item of restored) {
      if (item.kind !== 'invoice' || !item.data.sendHistory) continue;
      const dates = invoiceSendDates(item.data);
      if (dates.length && (!item.data.issuedAt || item.data.unsent === 'yes' || !validInvoiceDate(item.data.issueDate) || dates.some(day => day < item.data.issueDate || day > parisDate()))) return reject(400, 'Historique d’envoi incohérent dans la sauvegarde.');
    }

    const pdfs = await store.pdfNames();
    const numbers = new Set(entries.filter(entry => entry.kind === 'invoice' && entry.data.invoiceNumber).map(entry => invoiceNumberKey(entry.data.invoiceNumber)));
    const hashes = new Set(entries.filter(entry => entry.kind === 'invoice').flatMap(entry => [entry.data.sourceSha256, entry.data.pdfSha256]).filter(Boolean));
    const conflictNumbers = new Set(items.filter(item => item.kind === 'invoice' && item.data.historical === 'yes' && item.data.numberConflict === 'yes').map(item => invoiceNumberKey(item.data.invoiceNumber)));
    const pdfBytes = new Map<string, Buffer>();
    for (const item of restored) {
      if (item.kind !== 'invoice') continue;
      const number = item.data.invoiceNumber && invoiceNumberKey(item.data.invoiceNumber);
      let hash = '';
      if (item.data.sourcePdf) {
        const bytes = Buffer.from(item.data.sourcePdf, 'base64');
        if (bytes.length > maxInvoicePdfBytes || !bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) return reject(400, 'PDF original invalide dans la sauvegarde.');
        hash = sha256Hex(bytes); item.data.sourceSha256 = hash; pdfBytes.set(item.id, bytes);
      }
      if ((number && numbers.has(number) && !(item.data.historical === 'yes' && conflictNumbers.has(number))) || (hash && hashes.has(hash))) return reject(409, 'Une facture de la sauvegarde existe déjà sous un autre identifiant. Aucun élément ajouté.');
      if (number) numbers.add(number);
      if (hash) hashes.add(hash);
    }

    const folders = new Map([...entries, ...restored.map(item => ({ id: item.id, kind: item.kind, data: item.data }))].filter(entry => entry.kind === 'contact').map(entry => [entry.id, entry.data.driveFolder || '']));
    const order = (item: Item) => item.id === billingProfileId ? 0 : ({ contact: 1, project: 2, expense: 3, gain: 4, invoice: 5 } as Record<Kind, number>)[item.kind];
    const counts = { inserted: 0, pdfs: 0 };
    try {
      for (const item of [...restored].sort((a, b) => order(a) - order(b))) {
        let data = item.data;
        const storeKind = item.id === billingProfileId && item.kind === 'contact' ? 'profile' : item.kind;
        if (item.kind === 'invoice') {
          const bytes = pdfBytes.get(item.id);
          if (bytes) {
            const known = pdfs.find(pdf => pdf.sha256 === item.data.sourceSha256);
            let file = known ? { fileId: known.fileId, sha256: known.sha256 || item.data.sourceSha256 } : null;
            if (!file) {
              const folder = safeFileName(folders.get(data.clientId) || data.client || 'Sans client');
              const name = data.invoiceNumber ? invoicePdfFilename(data.invoiceNumber) : `${safeFileName(data.name, 'Facture')}.pdf`;
              try { file = await store.savePdf(folder, name, bytes); } catch (error) {
                if (!(error instanceof ConflictError)) throw error;
                file = await store.savePdf(folder, name.replace(/\.pdf$/, ` (${item.id.slice(0, 8)}).pdf`), bytes);
              }
              pdfs.push({ fileId: file.fileId, name, folder, sha256: file.sha256 }); counts.pdfs += 1;
            }
            data = { ...data, sourcePdf: '', pdfFileId: file.fileId, pdfSha256: file.sha256 };
          } else if (data.pdfFileId && !pdfs.some(pdf => pdf.fileId === data.pdfFileId)) {
            data = { ...data, pdfFileId: '', pdfSha256: '' };
          }
          if (data.historical === 'yes' && data.issuedAt && data.unsent !== 'yes') data = withIssuedDigest(data);
        }
        await store.create(storeKind, data, { id: item.id, createdAt: item.createdAt });
        counts.inserted += 1;
      }
    } catch {
      return reject(503, `Restauration interrompue après ${counts.inserted} élément(s). Relance l’import : ceux déjà créés sont ignorés.`);
    }
    return ok({ inserted: counts.inserted, skipped: items.length - restored.length, pdfsWritten: counts.pdfs });
  });
}
