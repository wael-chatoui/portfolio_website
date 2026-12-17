import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import { configured, emailMatches } from './studio';
import { StoreError } from './studio-store';

// The studio session, without Next.js: the encrypted `studio_drive` cookie, the owner check, the refresh of the Google access token.
// Server side only. studio-auth.ts binds these pieces to the request cookies.

export const driveCookieName = 'studio_drive';
export const driveSessionMaxAge = 12 * 60 * 60;
export const driveScope = 'https://www.googleapis.com/auth/drive';
const tokenUrl = 'https://oauth2.googleapis.com/token';
const revokeUrl = 'https://oauth2.googleapis.com/revoke';
const aboutUrl = 'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)';
const renewMargin = 5 * 60 * 1000;

/** The Google session is gone or refused: the owner must sign in again. */
export class AuthError extends StoreError {
  constructor(message = 'Reconnecte-toi.') { super(message, 401); this.name = 'AuthError'; }
}

type FetchLike = typeof fetch;

// ---------- Encrypted cookie ----------

export type DriveSession = { refreshToken: string; expiresAt: number; userId: string; email: string };

const secret = () => process.env.STUDIO_SESSION_SECRET || '';
const cookieKey = (purpose: string) => Buffer.from(hkdfSync('sha256', secret(), Buffer.alloc(0), purpose, 32));
const drivePurpose = 'studio-drive';
const b64 = (bytes: Buffer) => bytes.toString('base64url');

/** AES-256-GCM, key = HKDF-SHA256(STUDIO_SESSION_SECRET, info = purpose): a cookie made for one use is not accepted for another. Format v1.<iv>.<tag>.<cipher>. */
export function seal(purpose: string, value: unknown): string {
  if (!configured()) throw new Error('Studio non configuré');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', cookieKey(purpose), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return `v1.${b64(iv)}.${b64(cipher.getAuthTag())}.${b64(body)}`;
}

/** The sealed object, or null for anything wrong: other format, tampering, other key, other purpose. */
export function openSealed(purpose: string, value: string | undefined): Record<string, unknown> | null {
  if (!value || value.length > 4096 || !configured()) return null;
  const parts = value.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1' || !parts.slice(1).every(part => /^[A-Za-z0-9_-]+$/.test(part))) return null;
  try {
    const iv = Buffer.from(parts[1], 'base64url'); const tag = Buffer.from(parts[2], 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = createDecipheriv('aes-256-gcm', cookieKey(purpose), iv);
    decipher.setAuthTag(tag);
    const parsed: unknown = JSON.parse(Buffer.concat([decipher.update(Buffer.from(parts[3], 'base64url')), decipher.final()]).toString('utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch { return null; }
}

export const sealDriveSession = (session: DriveSession): string => seal(drivePurpose, { rt: session.refreshToken, exp: session.expiresAt, sub: session.userId, email: session.email });

/** Null for anything wrong, an expired session included. */
export function openDriveSession(value: string | undefined, now = Date.now()): DriveSession | null {
  const parsed = openSealed(drivePurpose, value);
  if (!parsed) return null;
  const { rt, exp, sub, email } = parsed;
  if (typeof rt !== 'string' || !rt || typeof sub !== 'string' || !sub || typeof email !== 'string' || typeof exp !== 'number' || !Number.isFinite(exp) || exp <= now) return null;
  return { refreshToken: rt, expiresAt: exp, userId: sub, email };
}

/** The session of a cookie that belongs to the current owner (STUDIO_EMAIL may have changed since it was made). */
export function ownerSession(cookie: string | undefined, now = Date.now()): DriveSession | null {
  const session = openDriveSession(cookie, now);
  return session && emailMatches(session.email) ? session : null;
}

// ---------- Google access token ----------

const accessTokens = new Map<string, { token: string; expiresAt: number }>();
const pending = new Map<string, Promise<string>>();
const keyOf = (refreshToken: string) => createHash('sha256').update(refreshToken).digest('hex');

/** Test hook. */
export function forgetAccessTokens() { accessTokens.clear(); pending.clear(); }

/** Exchanges the refresh token for an access token (instance memory only, renewed 5 minutes before the end). invalid_grant gives an AuthError. */
export async function accessTokenFor(refreshToken: string, options: { force?: boolean; fetch?: FetchLike; now?: number } = {}): Promise<string> {
  const key = keyOf(refreshToken); const now = options.now ?? Date.now();
  const cached = accessTokens.get(key);
  if (cached && !options.force && cached.expiresAt - renewMargin > now) return cached.token;
  const running = pending.get(key);
  if (running && !options.force) return running;
  const run = (async () => {
    const id = process.env.GOOGLE_CLIENT_ID || ''; const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
    if (!id || !clientSecret) throw new StoreError('Connexion Google non configurée.', 503);
    let response: Response;
    try {
      response = await (options.fetch || fetch)(tokenUrl, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: id, client_secret: clientSecret }), signal: AbortSignal.timeout(15000) });
    } catch { throw new StoreError('Google est injoignable, réessaie.', 502); }
    const body = await response.json().catch(() => null) as { access_token?: unknown; expires_in?: unknown; error?: unknown } | null;
    if (!response.ok) {
      if (body?.error === 'invalid_grant' || (body?.error === 'invalid_client' && response.status === 401)) throw new AuthError();
      throw new StoreError('Google a refusé la demande, réessaie.', 502);
    }
    if (typeof body?.access_token !== 'string' || !body.access_token) throw new StoreError('Réponse de Google inattendue.', 502);
    const seconds = typeof body.expires_in === 'number' && body.expires_in > 0 ? body.expires_in : 3600;
    accessTokens.set(key, { token: body.access_token, expiresAt: now + seconds * 1000 });
    return body.access_token;
  })();
  pending.set(key, run);
  try { return await run; } finally { if (pending.get(key) === run) pending.delete(key); }
}

/** The Google account behind an access token (Drive about.get), lowercased; null when Drive does not answer (its API may be off in the Google project). */
export async function driveAccountEmail(accessToken: string, fetchFn: FetchLike = fetch): Promise<string | null> {
  try {
    const response = await fetchFn(aboutUrl, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(15000) });
    const body = await response.json().catch(() => null) as { user?: { emailAddress?: unknown }; error?: { errors?: { reason?: unknown }[] } } | null;
    if (!response.ok) {
      const reason = String(body?.error?.errors?.[0]?.reason || '').replace(/[^A-Za-z]/g, '').slice(0, 60);
      console.warn(`[studio] Google Drive a refusé la lecture du compte : ${response.status} ${reason}`);
      return null;
    }
    return typeof body?.user?.emailAddress === 'string' && body.user.emailAddress ? body.user.emailAddress.trim().toLowerCase() : null;
  } catch { return null; }
}

/** Best effort: the refresh token stops working at Google. */
export async function revokeRefreshToken(refreshToken: string, fetchFn: FetchLike = fetch): Promise<void> {
  accessTokens.delete(keyOf(refreshToken));
  try { await fetchFn(revokeUrl, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: refreshToken }), signal: AbortSignal.timeout(8000) }); } catch { /* the cookie is cleared anyway */ }
}
