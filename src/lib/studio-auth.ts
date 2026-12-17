import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookieName, devAuthEnabled, ownerEmail, validSession } from './studio';
import { AuthError, accessTokenFor, driveCookieName, ownerFromSession, type DriveSession } from './studio-drive-session';
import { StoreError, type StudioStore } from './studio-store';
import { DriveStore } from './studio-store-drive';
import { FolderStore } from './studio-store-folder';
import { MemoryStore } from './studio-store-memory';

// Who is signed in, and which store they read. Server only.
// Production: Supabase checks the Google login (cookies `sb-*`), the encrypted cookie `studio_drive` holds the Drive refresh token.
// Local mode (STUDIO_DEV_AUTH=1, never in production or on Vercel): the HMAC cookie `studio_session` stands in for both.

export { AuthError };

export type CookieEntry = { name: string; value: string };
export type CookieWrite = { name: string; value: string; options?: Record<string, unknown> };

export function supabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL || ''; const key = process.env.SUPABASE_PUBLISHABLE_KEY || '';
  return url && key ? { url, key } : null;
}

export const supabaseCookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' });

/** A Supabase client on the cookies of one request. `write` receives what must go on the response (it may refuse, as Server Components do). */
export function supabaseServer(read: () => CookieEntry[], write: (cookies: CookieWrite[], headers: Record<string, string>) => void): SupabaseClient | null {
  const config = supabaseConfig();
  if (!config) return null;
  return createServerClient(config.url, config.key, {
    cookieOptions: supabaseCookieOptions(),
    cookies: { getAll: read, setAll: (list, headers) => write(list, headers) },
  });
}

async function readOnlyClient(): Promise<{ client: SupabaseClient | null; cookie: string | undefined; dev: string | undefined }> {
  const store = await cookies();
  const client = supabaseServer(() => store.getAll().map(({ name, value }) => ({ name, value })), list => {
    // Server Components cannot set cookies: the proxy refreshes the tokens on the way in.
    try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* ignored */ }
  });
  return { client, cookie: store.get(driveCookieName)?.value, dev: store.get(cookieName)?.value };
}

/** The Drive session of the signed-in owner, or null. */
async function driveSession(): Promise<DriveSession | null> {
  const { client, cookie } = await readOnlyClient();
  if (!client) return null;
  try {
    const { data } = await client.auth.getClaims();
    return ownerFromSession(data?.claims, cookie);
  } catch { return null; }
}

export async function getOwner(): Promise<{ email: string } | null> {
  if (devAuthEnabled()) {
    const { dev } = await readOnlyClient().catch(() => ({ dev: undefined }));
    return validSession(dev) ? { email: ownerEmail() } : null;
  }
  const session = await driveSession();
  return session ? { email: session.email } : null;
}

let memoryStore: MemoryStore | undefined;

/** The store of the signed-in owner. Throws an AuthError when the Google session is gone. */
export async function getStore(): Promise<StudioStore> {
  const kind = (process.env.STUDIO_STORE || 'drive').trim().toLowerCase();
  if (devAuthEnabled()) {
    if (!(await getOwner())) throw new AuthError();
    if (kind === 'folder') {
      const dir = process.env.STUDIO_LOCAL_DIR || '';
      if (!dir) throw new StoreError('STUDIO_LOCAL_DIR est vide.', 503);
      return new FolderStore(dir);
    }
    if (kind === 'memory') return (memoryStore ||= new MemoryStore());
    throw new StoreError('Le mode local demande STUDIO_STORE=folder.', 503);
  }
  if (kind !== 'drive') {
    if (kind === 'folder' && process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
      if (!(await getOwner())) throw new AuthError();
      return new FolderStore(process.env.STUDIO_LOCAL_DIR || '');
    }
    throw new StoreError('Stockage non autorisé ici.', 503);
  }
  const session = await driveSession();
  if (!session) throw new AuthError();
  const refreshToken = session.refreshToken;
  return new DriveStore({ rootId: process.env.STUDIO_DRIVE_ROOT_ID || '', getToken: force => accessTokenFor(refreshToken, { force }) });
}
