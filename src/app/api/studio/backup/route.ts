import { exportBackup, importBackup, maxBackupBytes } from '@/lib/studio-service';
import { send, withStudio } from '@/lib/studio-route';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export const GET = (request: Request) => withStudio(request, false, async store => {
  const result = await exportBackup(store);
  return send(result, result.status === 200 ? { 'Content-Disposition': 'attachment; filename="studio-sauvegarde.json"' } : undefined);
});
export const POST = (request: Request) => withStudio(request, true, async store => {
  if (Number(request.headers.get('content-length') || 0) > maxBackupBytes) return send({ status: 413, body: { error: 'Fichier trop volumineux.' } });
  return send(await importBackup(store, await request.text()));
});
