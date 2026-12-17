import { cookies } from 'next/headers';
import { cookieName, devAuthEnabled, ownerEmail, validSession } from './studio';
import { AuthError, accessTokenFor, driveCookieName, ownerSession, type DriveSession } from './studio-drive-session';
import { StoreError, type StudioStore } from './studio-store';
import { DriveStore } from './studio-store-drive';
import { FolderStore } from './studio-store-folder';
import { MemoryStore } from './studio-store-memory';

// Who is signed in, and which store they read. Server only.
// Production: the encrypted cookie `studio_drive`, made after the Google sign-in, names the owner and holds the Drive refresh token.
// Local mode (STUDIO_DEV_AUTH=1, never in production or on Vercel): the HMAC cookie `studio_session` stands in for both.

export { AuthError };

/** The session of the signed-in owner, or null. */
async function driveSession(): Promise<DriveSession | null> {
  return ownerSession((await cookies()).get(driveCookieName)?.value);
}

export async function getOwner(): Promise<{ email: string } | null> {
  if (devAuthEnabled()) {
    return validSession((await cookies()).get(cookieName)?.value) ? { email: ownerEmail() } : null;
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
