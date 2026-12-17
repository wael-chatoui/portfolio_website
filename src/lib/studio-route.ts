import { NextResponse } from 'next/server';
import { sameOrigin } from './studio';
import { getOwner, getStore } from './studio-auth';
import type { StudioStore } from './studio-store';
import type { Entry } from './studio-store';
import type { Result, ServiceOptions } from './studio-service';

// Shared by the studio routes: origin check on writes, owner check, store, and the answer format. Server side only.

const headers = { 'Cache-Control': 'private, no-store' };
const unauthorized = () => NextResponse.json({ error: 'Session expirée. Reconnecte-toi.' }, { status: 401, headers });
export const send = (result: Result, extra?: HeadersInit) => NextResponse.json(result.body, { status: result.status, headers: { ...headers, ...extra } });

/** Link to the file for records stored in Drive (their file id is a plain token, never a path). */
export const serviceOptions: ServiceOptions = {
  driveUrl: (entry: Entry) => /^[A-Za-z0-9_-]{15,}$/.test(entry.fileId) ? `https://drive.google.com/file/d/${entry.fileId}/view` : undefined,
};

export async function withStudio(request: Request, write: boolean, handler: (store: StudioStore) => Promise<Response>): Promise<Response> {
  if (write && !sameOrigin(request)) return NextResponse.json({ error: 'Requête refusée.' }, { status: 403 });
  try {
    if (!await getOwner()) return unauthorized();
    return await handler(await getStore());
  } catch (error) {
    if (error instanceof Error && error.name === 'AuthError') return unauthorized();
    return NextResponse.json({ error: write ? 'Enregistrement impossible. Réessaie.' : 'Chargement impossible. Réessaie.' }, { status: 503, headers });
  }
}
