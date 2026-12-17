import { listPdfs } from '@/lib/studio-service';
import { send, withStudio } from '@/lib/studio-route';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export const GET = (request: Request) => withStudio(request, false, async store => send(await listPdfs(store)));
