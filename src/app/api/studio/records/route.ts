import { deleteRecord, listRecords, saveRecord } from '@/lib/studio-service';
import { send, serviceOptions, withStudio } from '@/lib/studio-route';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export const GET = (request: Request) => withStudio(request, false, async store => send(await listRecords(store, serviceOptions)));
export const POST = (request: Request) => withStudio(request, true, async store => {
  let body: unknown;
  try { body = await request.json(); } catch { return send({ status: 400, body: { error: 'Requête invalide.' } }); }
  return send(await saveRecord(store, body, serviceOptions));
});
export const DELETE = (request: Request) => withStudio(request, true, async store => {
  let body: unknown;
  try { body = await request.json(); } catch { return send({ status: 400, body: { error: 'Requête invalide.' } }); }
  return send(await deleteRecord(store, body));
});
