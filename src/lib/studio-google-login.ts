import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { emailMatches, ownerEmail } from './studio';
import { driveScope, openSealed, seal } from './studio-drive-session';

// Google sign-in of the studio (OpenID Connect, authorization code with PKCE), without Next.js. Server side only.
// The `studio_login` cookie ties the answer of Google to the browser that asked: it holds the state, the nonce and the PKCE verifier.

export const loginCookieName = 'studio_login';
export const loginCookiePath = '/api/studio/auth';
export const loginMaxAge = 10 * 60;
export const callbackPath = '/api/studio/auth/callback';
const authorizeUrl = 'https://accounts.google.com/o/oauth2/v2/auth';
const tokenUrl = 'https://oauth2.googleapis.com/token';
const issuers = ['https://accounts.google.com', 'accounts.google.com'];
const purpose = 'studio-login';

type Login = { state: string; nonce: string; verifier: string; exp: number };
/** `refuse`: not the owner. `jeton`: Drive access was not granted. `echec`: anything else. */
export type LoginFailure = 'refuse' | 'jeton' | 'echec';
export type LoginResult = { ok: true; refreshToken: string; userId: string; email: string } | { ok: false; reason: LoginFailure; refreshToken?: string };

export const googleClientConfigured = () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
const random = () => randomBytes(32).toString('base64url');
const same = (a: string, b: string) => { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** The address of the Google sign-in page and the sealed cookie to set with it. */
export function startLogin(origin: string, now = Date.now()): { url: string; cookie: string } {
  const login: Login = { state: random(), nonce: random(), verifier: random(), exp: now + loginMaxAge * 1000 };
  const url = new URL(authorizeUrl);
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '', redirect_uri: origin + callbackPath, response_type: 'code',
    scope: `openid email ${driveScope}`, access_type: 'offline', prompt: 'consent', login_hint: ownerEmail(),
    state: login.state, nonce: login.nonce, code_challenge_method: 'S256', code_challenge: createHash('sha256').update(login.verifier).digest('base64url'),
  }).toString();
  return { url: url.toString(), cookie: seal(purpose, login) };
}

/** The payload of an ID token received straight from Google over HTTPS (so its signature is not checked again). */
function payloadOf(token: unknown): Record<string, unknown> | null {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const value: unknown = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch { return null; }
}

/** Checks the answer of Google and exchanges the code. A refused result may carry a refresh token: the caller revokes it. */
export async function finishLogin(input: { origin: string; code: string | null; state: string | null; cookie: string | undefined; fetch?: typeof fetch; now?: number }): Promise<LoginResult> {
  const now = input.now ?? Date.now();
  const failed: LoginResult = { ok: false, reason: 'echec' };
  const login = openSealed(purpose, input.cookie) as Partial<Login> | null;
  if (!login || typeof login.state !== 'string' || typeof login.nonce !== 'string' || typeof login.verifier !== 'string' || typeof login.exp !== 'number' || login.exp <= now) return failed;
  if (!input.state || !same(input.state, login.state) || !input.code || input.code.length > 2048 || !googleClientConfigured()) return failed;
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  let body: Record<string, unknown> | null;
  try {
    const response = await (input.fetch || fetch)(tokenUrl, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(15000), body: new URLSearchParams({ grant_type: 'authorization_code', code: input.code, redirect_uri: input.origin + callbackPath, client_id: clientId, client_secret: process.env.GOOGLE_CLIENT_SECRET || '', code_verifier: login.verifier }) });
    body = await response.json() as Record<string, unknown> | null;
    if (!response.ok || !body) return failed;
  } catch { return failed; }
  const refreshToken = typeof body.refresh_token === 'string' ? body.refresh_token : '';
  const stop = (reason: LoginFailure): LoginResult => ({ ok: false, reason, ...(refreshToken ? { refreshToken } : {}) });
  const claims = payloadOf(body.id_token);
  if (!claims || !issuers.includes(String(claims.iss)) || claims.aud !== clientId || typeof claims.exp !== 'number' || claims.exp * 1000 <= now
    || typeof claims.nonce !== 'string' || !same(claims.nonce, login.nonce) || typeof claims.sub !== 'string' || !claims.sub) return stop('echec');
  if (typeof claims.email !== 'string' || String(claims.email_verified) !== 'true' || !emailMatches(claims.email)) return stop('refuse');
  // The owner can untick Drive on the consent screen: the answer lists what was really granted.
  if (!refreshToken || !String(body.scope || '').split(' ').includes(driveScope)) return stop('jeton');
  return { ok: true, refreshToken, userId: claims.sub, email: claims.email.trim().toLowerCase() };
}
