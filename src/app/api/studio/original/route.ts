import { readOriginal } from '@/lib/studio-service';
import { send, withStudio } from '@/lib/studio-route';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export const GET = (request: Request) => withStudio(request, false, async store => {
  const result = await readOriginal(store, new URL(request.url).searchParams.get('id') || '');
  if (!('bytes' in result)) return send(result);
  return new Response(Buffer.from(result.bytes), { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'private, no-store', 'Content-Disposition': `attachment; filename="${result.filename}"`, 'X-Content-Type-Options': 'nosniff' } });
});
