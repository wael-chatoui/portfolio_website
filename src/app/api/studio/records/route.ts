import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createHash, randomUUID } from 'node:crypto';
import { billingProfileId } from '@/lib/studio-profile';
import { invoiceIssueProblem, invoiceNumberKey, invoiceNumberParts, followingInvoiceNumber, parisDate, deletableInvoiceId, rewoundSequence, validInvoiceDate, invoiceReplacementProblem, invoiceSendDates, invoiceSendUpdate } from '@/lib/studio-invoice-policy';
import { nextPaidAt } from '@/lib/studio-collection';
import { clean, cookieName, db, kinds, sameOrigin, validSession, type Kind } from '@/lib/studio';

export const dynamic = 'force-dynamic';
async function allowed() { return validSession((await cookies()).get(cookieName)?.value); }
const unauthorized = () => NextResponse.json({ error: 'Session expirée. Reconnecte-toi.' }, { status: 401 });
export async function GET() {
  if (!await allowed()) return unauthorized();
  try { const result = await db().query("SELECT id, kind, data - 'sourcePdf' AS data, updated_at FROM studio_records WHERE id <> $1 ORDER BY updated_at DESC", [billingProfileId]); return NextResponse.json({ records: result.rows }, { headers: { 'Cache-Control': 'private, no-store' } }); }
  catch { return NextResponse.json({ error: 'Impossible de charger les données. Vérifie la connexion à la base.' }, { status: 503 }); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Requête refusée.' }, { status: 403 });
  if (!await allowed()) return unauthorized();
  try {
    const body = await request.json(); const kind = body.kind as Kind;
    if (!kinds.includes(kind)) return NextResponse.json({ error: 'Type inconnu.' }, { status: 400 });
    const submitted = kind === 'invoice' && body.data && typeof body.data === 'object' && !Array.isArray(body.data)
      ? { ...body.data, replacesInvoiceId: body.id && body.issue !== true ? '' : body.data.replacesInvoiceId,
        ...(body.issue === true && body.data.replacesInvoiceId ? { invoiceNumber: '' } : {}),
        replacesInvoiceNumber: '', replacesInvoiceDate: '', replacesInvoiceDueDate: '' } : body.data;
    const data = clean(kind, submitted); if (!data) return NextResponse.json({ error: 'Vérifie le nom et les champs saisis.' }, { status: 400 });
    const paymentOnly = body.update === 'payment';
    const sendOnly = body.update === 'send';
    if (sendOnly && (kind !== 'invoice' || !body.id)) return NextResponse.json({ error: 'Choisis une facture déjà créée.' }, { status: 400 });
    if (paymentOnly && (kind !== 'invoice' || !body.id || !['Payé', 'Non payé'].includes(data.status))) {
      return NextResponse.json({ error: 'Choisis un état de paiement valide.' }, { status: 400 });
    }
    const id = typeof body.id === 'string' ? body.id.toLowerCase() : body.id || randomUUID();
    if (id === billingProfileId || data.role === 'billing-profile') return NextResponse.json({ error: 'Élément réservé.' }, { status: 400 });
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
    if (kind !== 'invoice') {
      const result = body.id
        ? await db().query('UPDATE studio_records SET data = $1, updated_at = now() WHERE id = $2 AND kind = $3 RETURNING id', [data, id, kind])
        : await db().query('INSERT INTO studio_records (id, kind, data) VALUES ($1, $2, $3) RETURNING id', [id, kind, data]);
      if (!result.rowCount) return NextResponse.json({ error: 'Élément introuvable.' }, { status: 404 });
      return NextResponse.json({ id });
    }
    const client = await db().connect();
    try {
      await client.query('BEGIN');
      const profileResult = await client.query("SELECT data FROM studio_records WHERE id = $1 AND kind = 'contact' FOR UPDATE", [billingProfileId]);
      const profile = profileResult.rows[0]?.data;
      const previousResult = body.id ? await client.query("SELECT data, updated_at FROM studio_records WHERE id = $1 AND kind = 'invoice' FOR UPDATE", [id]) : null;
      if (body.id && !previousResult?.rowCount) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Élément introuvable.' }, { status: 404 }); }
      const previous = previousResult?.rows[0]?.data;
      const invoices = await client.query("SELECT id, kind, data - 'sourcePdf' AS data FROM studio_records WHERE kind = 'invoice'");
      const successor = invoices.rows.find(r => r.data.issuedAt && r.data.replacesInvoiceId === id);
      if (sendOnly) {
        const result = invoiceSendUpdate(previous || {}, body.sentOn, parisDate(), successor?.data.issueDate);
        if (!result.data) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'sentOn', error: result.error }, { status: 400 }); }
        const updated = result.data;
        const changed = JSON.stringify(updated) !== JSON.stringify(previous);
        if (changed) await client.query("UPDATE studio_records SET data = $1, updated_at = now() WHERE id = $2", [updated, id]);
        await client.query('COMMIT');
        const publicData = { ...updated }; delete publicData.sourcePdf;
        return NextResponse.json({ id, record: { id, kind, data: publicData, updated_at: changed ? new Date().toISOString() : previousResult?.rows[0]?.updated_at } });
      }
      if (successor) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Cette facture est remplacée. Seul son historique d’envoi peut être complété.' }, { status: 409 }); }
      // References are always read from the original, never trusted from the submitted form.
      const replacementId = previous?.issuedAt ? previous.replacesInvoiceId || '' : data.replacesInvoiceId;
      data.replacesInvoiceId = replacementId;
      data.replacesInvoiceNumber = ''; data.replacesInvoiceDate = ''; data.replacesInvoiceDueDate = '';
      if (replacementId) {
        if (!/^[0-9a-f-]{36}$/i.test(replacementId) || replacementId === id || data.historical === 'yes') { await client.query('ROLLBACK'); return NextResponse.json({ field: 'replacesInvoiceId', error: 'Référence de facture originale invalide.' }, { status: 400 }); }
        const original = invoices.rows.find(r => r.id === replacementId)?.data;
        if (!original) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'replacesInvoiceId', error: 'Facture originale introuvable.' }, { status: 404 }); }
        if (invoices.rows.some(r => r.id !== id && r.data.issuedAt && r.data.replacesInvoiceId === replacementId)) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Cette facture a déjà une rectificative.' }, { status: 409 }); }
        if (!previous?.issuedAt && body.confirmUnpaid !== true) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'confirmUnpaid', error: 'Confirme explicitement que la facture originale n’a reçu aucun règlement.' }, { status: 400 }); }
        // Metadata-only updates do not resubmit the issue date.
        const problem = invoiceReplacementProblem(original, previous?.issuedAt && body.update !== 'edit' ? previous : data);
        if (problem) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'replacesInvoiceId', error: problem }, { status: 400 }); }
        const replacementDate = previous?.issuedAt && body.update !== 'edit' ? previous.issueDate : data.issueDate;
        if (invoiceSendDates(original).some(day => day > replacementDate)) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'issueDate', error: 'La rectificative ne peut pas précéder un envoi enregistré de l’original.' }, { status: 400 }); }
        data.replacesInvoiceNumber = original.invoiceNumber;
        data.replacesInvoiceDate = original.issueDate;
        data.replacesInvoiceDueDate = validInvoiceDate(original.dueDate) ? original.dueDate : '';
      }
      if (previous?.issuedAt && body.update === 'edit') {
        // An invoice that has not been sent yet stays editable; its number and creation stamp are kept.
        if (previous.unsent !== 'yes' || previous.historical === 'yes') { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Cette facture a été envoyée : elle ne peut plus être modifiée. Fais une facture rectificative.' }, { status: 409 }); }
        const problem = invoiceIssueProblem(data);
        if (problem) { await client.query('ROLLBACK'); return NextResponse.json({ field: problem.field, error: problem.message }, { status: 400 }); }
        const others = await client.query("SELECT data->>'issueDate' AS date, data->>'issuedAt' AS issued FROM studio_records WHERE kind = 'invoice' AND id <> $1 AND COALESCE(data->>'issuedAt', '') <> '' AND COALESCE(data->>'historical', '') <> 'yes'", [id]);
        const before = others.rows.filter(r => r.date && r.issued < previous.issuedAt).map(r => r.date).sort().at(-1);
        const after = others.rows.filter(r => r.date && r.issued > previous.issuedAt).map(r => r.date).sort()[0];
        if ((before && data.issueDate < before) || (after && data.issueDate > after)) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'issueDate', error: 'La date doit respecter la chronologie des factures déjà enregistrées.' }, { status: 400 }); }
        const today = parisDate();
        const status = ['Payé', 'Non payé'].includes(data.status) ? data.status : 'Non payé';
        const stillUnsent = data.unsent === 'yes' && status !== 'Payé';
        if (data.paidAt > today) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'paidAt', error: 'La date d’encaissement ne peut pas être dans le futur.' }, { status: 400 }); }
        const updated = {
          ...data, invoiceNumber: previous.invoiceNumber, numberConflict: previous.numberConflict || '', issuedAt: previous.issuedAt,
          historical: '', sourcePdf: '', sourceName: '', sourceSha256: '', paymentUnconfirmed: '', status,
          paidAt: status === 'Payé' ? nextPaidAt(status, data.paidAt, previous.paidAt || '', today) : '',
          unsent: stillUnsent ? 'yes' : '', sentAt: previous.sentAt || (stillUnsent ? '' : today), sendHistory: previous.sendHistory || '',
        };
        await client.query("UPDATE studio_records SET data = $1, updated_at = now() WHERE id = $2", [updated, id]);
        await client.query('COMMIT');
        return NextResponse.json({ id, record: { id, kind, data: updated, updated_at: new Date().toISOString() } });
      }
      if (previous?.issuedAt) {
        const declared = Object.hasOwn(body.data, 'declared') ? data.declared : previous.declared || '';
        const status = ['Payé', 'Non payé'].includes(data.status) ? data.status : previous.status;
        const language = previous.historical === 'yes' ? previous.language || 'fr' : data.language || previous.language || 'fr';
        const today = parisDate();
        const requestedPaidAt = Object.hasOwn(body.data, 'paidAt') ? data.paidAt : '';
        if (requestedPaidAt > today) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'paidAt', error: 'La date d’encaissement ne peut pas être dans le futur.' }, { status: 400 }); }
        const paymentChanged = status !== previous.status || previous.paymentUnconfirmed === 'yes' || !!requestedPaidAt;
        const paidAt = paymentChanged ? nextPaidAt(status, requestedPaidAt, previous.paidAt || '', today) : previous.paidAt || '';
        let updated;
        if (paymentOnly) {
          // Choosing a payment state on an unsent invoice means it has now been sent.
          updated = { ...previous, status, paymentUnconfirmed: '', paidAt, unsent: '', sentAt: previous.sentAt || (previous.unsent === 'yes' ? today : '') };
        } else if (body.update === 'declaration') {
          updated = { ...previous, declared };
        } else {
          const paymentUnconfirmed = Object.hasOwn(body.data, 'paymentUnconfirmed')
            ? data.paymentUnconfirmed === 'yes' ? 'yes' : ''
            : previous.paymentUnconfirmed || '';
          updated = { ...previous, declared, language, status, paymentUnconfirmed, paidAt: paymentUnconfirmed === 'yes' ? previous.paidAt || '' : paidAt };
        }
        await client.query("UPDATE studio_records SET data = $1, updated_at = now() WHERE id = $2", [updated, id]);
        await client.query('COMMIT'); return NextResponse.json({ id });
      }
      if (paymentOnly) {
        await client.query('ROLLBACK');
        return NextResponse.json({ error: 'Crée d’abord cette facture.' }, { status: 409 });
      }
      if (body.issue !== true) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Recharge le Studio avant de créer une facture.' }, { status: 400 }); }
      if (!profile) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'seller', error: 'Renseigne tes coordonnées de facturation.' }, { status: 400 }); }
      const numbers = await client.query("SELECT id, data->>'invoiceNumber' AS number, data->>'sourceSha256' AS hash, data->>'issueDate' AS date, data->>'issuedAt' AS issued FROM studio_records WHERE kind = 'invoice' AND id <> $1", [id]);
      const used = new Set(numbers.rows.filter(r => r.number && (data.historical !== 'yes' || r.issued)).map(r => invoiceNumberKey(r.number)));
      const maxInv = Math.max(Number(profile.invoiceSequence || 0), ...numbers.rows.map(r => { const p = invoiceNumberParts(r.number || ''); return p && p.prefix.replace(/[^A-Za-z0-9]/g,'').toUpperCase() === 'INV' ? p.number : 0; }));
      let last = profile.invoiceLastNumber || `INV${String(maxInv).padStart(3, '0')}`;
      const lastParts = invoiceNumberParts(last);
      if (lastParts?.prefix.replace(/[^A-Za-z0-9]/g,'').toUpperCase() === 'INV' && lastParts.number < maxInv) last = lastParts.prefix + String(maxInv).padStart(lastParts.digits.length, '0');
      let number = replacementId ? '' : data.invoiceNumber;
      if (data.historical === 'yes' && !number) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'invoiceNumber', error: 'Renseigne le numéro exact du PDF original.' }, { status: 400 }); }
      if (number && !invoiceNumberParts(number)) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'invoiceNumber', error: 'Le numéro doit se terminer par des chiffres et contenir uniquement lettres, chiffres, points, tirets ou barres obliques.' }, { status: 400 }); }
      if (!number) {
        number = followingInvoiceNumber(last) || '';
        while (number && used.has(invoiceNumberKey(number))) number = followingInvoiceNumber(number) || '';
      }
      if (!number) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Numérotation indisponible.' }, { status: 400 }); }
      const numberConflict = used.has(invoiceNumberKey(number));
      if (numberConflict && !(data.historical === 'yes' && data.numberConflict === 'yes')) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'invoiceNumber', error: 'Ce numéro de facture est déjà utilisé. Choisis un autre numéro.' }, { status: 409 }); }
      data.invoiceNumber = number;
      data.numberConflict = numberConflict ? 'yes' : '';
      if (data.historical === 'yes') {
        if (!data.sourcePdf) {
          await client.query('ROLLBACK');
          return NextResponse.json({ field: 'sourcePdf', error: 'Choisis le PDF original à importer.' }, { status: 400 });
        }
        if (!data.issueDate || !Number.isFinite(Date.parse(data.issueDate + 'T12:00:00Z')) || new Date(data.issueDate + 'T12:00:00Z').toISOString().slice(0,10) !== data.issueDate) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'issueDate', error: 'Vérifie la date de facture du PDF original.' }, { status: 400 }); }
        const bytes = Buffer.from(data.sourcePdf, 'base64');
        if (bytes.length > 2000000 || !bytes.subarray(0,5).equals(Buffer.from('%PDF-'))) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'sourcePdf', error: 'Le fichier doit être un PDF de moins de 2 Mo.' }, { status: 400 }); }
        data.sourceSha256 = createHash('sha256').update(bytes).digest('hex');
        if (numbers.rows.some(r => r.hash === data.sourceSha256)) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'sourcePdf', error: 'Ce PDF original est déjà enregistré.' }, { status: 409 }); }
      } else {
        const problem = invoiceIssueProblem(data);
        if (problem) { await client.query('ROLLBACK'); return NextResponse.json({ field: problem.field, error: problem.message }, { status: 400 }); }
        const latestDate = numbers.rows.filter(r => r.date).map(r => r.date).sort().at(-1);
        if (latestDate && data.issueDate < latestDate) { await client.query('ROLLBACK'); return NextResponse.json({ field: 'issueDate', error: 'La date doit respecter la chronologie des factures déjà enregistrées.' }, { status: 400 }); }
        data.sourcePdf = ''; data.sourceName = ''; data.sourceSha256 = '';
      }
      if (replacementId) { data.status = 'Non payé'; data.paidAt = ''; data.paymentUnconfirmed = ''; }
      data.issuedAt = new Date().toISOString();
      // New invoices start unsent and editable; imported originals were already sent.
      data.unsent = data.historical === 'yes' ? '' : 'yes';
      data.sentAt = ''; data.sendHistory = '';
      const chosen = invoiceNumberParts(number)!; const currentLast = invoiceNumberParts(last);
      const sameSeries = currentLast && chosen.prefix.replace(/[^A-Za-z0-9]/g,'').toUpperCase() === currentLast.prefix.replace(/[^A-Za-z0-9]/g,'').toUpperCase();
      if ((sameSeries && chosen.number > currentLast!.number) || (!sameSeries && data.historical !== 'yes')) last = number;
      const sequence = chosen.prefix.replace(/[^A-Za-z0-9]/g,'').toUpperCase() === 'INV' ? Math.max(maxInv, chosen.number) : maxInv;
      await client.query("UPDATE studio_records SET data = jsonb_set(jsonb_set(data, '{invoiceSequence}', to_jsonb($1::text)), '{invoiceLastNumber}', to_jsonb($2::text)), updated_at = now() WHERE id = $3", [String(sequence), last, billingProfileId]);
      if (body.id) await client.query("UPDATE studio_records SET data = $1, updated_at = now() WHERE id = $2 AND kind = 'invoice'", [data, id]);
      else await client.query("INSERT INTO studio_records (id, kind, data) VALUES ($1, 'invoice', $2)", [id, data]);
      await client.query('COMMIT');
      const publicData = { ...data };
      delete publicData.sourcePdf;
      return NextResponse.json({ id, record: { id, kind, data: publicData, updated_at: data.issuedAt } });
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  } catch { return NextResponse.json({ error: 'Enregistrement impossible. Réessaie.' }, { status: 503 }); }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Requête refusée.' }, { status: 403 });
  if (!await allowed()) return unauthorized();
  try { const { id } = await request.json(); if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });
    const client = await db().connect();
    try {
      await client.query('BEGIN');
      const profileResult = await client.query("SELECT data FROM studio_records WHERE id = $1 AND kind = 'contact' FOR UPDATE", [billingProfileId]);
      const target = await client.query("SELECT kind, data - 'sourcePdf' AS data FROM studio_records WHERE id = $1 AND id <> $2 FOR UPDATE", [id, billingProfileId]);
      const record = target.rows[0];
      if (!record) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Élément introuvable.' }, { status: 404 }); }
      if (record.kind === 'invoice' && record.data.issuedAt) {
        const invoices = await client.query("SELECT id, data - 'sourcePdf' AS data FROM studio_records WHERE kind = 'invoice'");
        if (invoices.rows.some(r => r.data.issuedAt && r.data.replacesInvoiceId === id) || deletableInvoiceId(invoices.rows) !== id) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Seule la dernière facture, jamais envoyée ni payée, peut être supprimée. Les autres sont conservées pour la numérotation.' }, { status: 409 }); }
        const profile = profileResult.rows[0]?.data;
        if (profile) await client.query("UPDATE studio_records SET data = $1, updated_at = now() WHERE id = $2", [rewoundSequence(profile, record.data.invoiceNumber), billingProfileId]);
      }
      await client.query('DELETE FROM studio_records WHERE id = $1', [id]);
      await client.query('COMMIT');
      return NextResponse.json({ ok: true });
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  } catch { return NextResponse.json({ error: 'Suppression impossible.' }, { status: 503 }); }
}
