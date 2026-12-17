import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import { configured, emailMatches } from './studio';
import { StoreError } from './studio-store';

// Google side of the studio sign-in, without Next.js: the encrypted `studio_drive` cookie, the refresh of the Google access token,
// the owner checks. Server side only. studio-auth.ts binds these pieces to the request cookies.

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
const cookieKey = () => Buffer.from(hkdfSync('sha256', secret(), Buffer.alloc(0), 'studio-drive', 32));
const b64 = (bytes: Buffer) => bytes.toString('base64url');

/** AES-256-GCM, key = HKDF-SHA256(STUDIO_SESSION_SECRET, info "studio-drive"). Format v1.<iv>.<tag>.<cipher>. */
export function sealDriveSession(session: DriveSession): string {
  if (!configured()) throw new Error('Studio non configuré');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', cookieKey(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify({ rt: session.refreshToken, exp: session.expiresAt, sub: session.userId, email: session.email }), 'utf8'), cipher.final()]);
  return `v1.${b64(iv)}.${b64(cipher.getAuthTag())}.${b64(body)}`;
}

/** Null for anything wrong: other format, tampering, other key, expired. */
export function openDriveSession(value: string | undefined, now = Date.now()): DriveSession | null {
  if (!value || value.length > 4096 || !configured()) return null;
  const parts = value.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1' || !parts.slice(1).every(part => /^[A-Za-z0-9_-]+$/.test(part))) return null;
  try {
    const iv = Buffer.from(parts[1], 'base64url'); const tag = Buffer.from(parts[2], 'base64url');
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = createDecipheriv('aes-256-gcm', cookieKey(), iv);
    decipher.setAuthTag(tag);
    const parsed: unknown = JSON.parse(Buffer.concat([decipher.update(Buffer.from(parts[3], 'base64url')), decipher.final()]).toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    const { rt, exp, sub, email } = parsed as Record<string, unknown>;
    if (typeof rt !== 'string' || !rt || typeof sub !== 'string' || !sub || typeof email !== 'string' || typeof exp !== 'number' || !Number.isFinite(exp) || exp <= now) return null;
    return { refreshToken: rt, expiresAt: exp, userId: sub, email };
  } catch { return null; }
}

// ---------- Owner checks ----------

export type OwnerClaims = { sub?: unknown; email?: unknown; exp?: unknown; user_metadata?: { email_verified?: unknown } | null };

/** Claims already signature-checked by Supabase: the e-mail must be the owner's, not refused as unverified, not expired. */
export function ownerFromClaims(claims: OwnerClaims | null | undefined, now = Date.now()): { email: string; userId: string } | null {
  if (!claims || typeof claims.sub !== 'string' || !claims.sub || typeof claims.email !== 'string') return null;
  if (typeof claims.exp !== 'number' || claims.exp * 1000 <= now) return null;
  if (claims.user_metadata?.email_verified === false) return null;
  if (!emailMatches(claims.email)) return null;
  return { email: claims.email.trim().toLowerCase(), userId: claims.sub };
}

/** A cookie belongs to the current Supabase user and to the owner. */
export function ownerFromSession(claims: OwnerClaims | null | undefined, cookie: string | undefined, now = Date.now()): (DriveSession & { email: string }) | null {
  const owner = ownerFromClaims(claims, now);
  const session = openDriveSession(cookie, now);
  if (!owner || !session || session.userId !== owner.userId || !emailMatches(session.email)) return null;
  return { ...session, email: owner.email };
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

/** The Google account behind an access token (Drive about.get), lowercased; '' when it cannot be read. */
export async function driveAccountEmail(accessToken: string, fetchFn: FetchLike = fetch): Promise<string> {
  try {
    const response = await fetchFn(aboutUrl, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) return '';
    const body = await response.json() as { user?: { emailAddress?: unknown } };
    return typeof body.user?.emailAddress === 'string' ? body.user.emailAddress.trim().toLowerCase() : '';
  } catch { return ''; }
}

/** Best effort: the refresh token stops working at Google. */
export async function revokeRefreshToken(refreshToken: string, fetchFn: FetchLike = fetch): Promise<void> {
  accessTokens.delete(keyOf(refreshToken));
  try { await fetchFn(revokeUrl, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: refreshToken }), signal: AbortSignal.timeout(8000) }); } catch { /* the cookie is cleared anyway */ }
}
