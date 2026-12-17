import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { AuthError, accessTokenFor, driveAccountEmail, forgetAccessTokens, openDriveSession, ownerFromClaims, ownerFromSession, revokeRefreshToken, sealDriveSession } from '../src/lib/studio-drive-session';

// Fictional addresses and tokens only.
const secretA = 'a'.repeat(40); const secretB = 'b'.repeat(40);
const owner = 'owner@example.test';
const now = 1_800_000_000_000;
const session = (extra: Partial<Parameters<typeof sealDriveSession>[0]> = {}) => ({ refreshToken: 'refresh-token-1', expiresAt: now + 12 * 3600 * 1000, userId: 'user-1', email: owner, ...extra });
const claims = (extra: Record<string, unknown> = {}) => ({ sub: 'user-1', email: owner, exp: now / 1000 + 600, user_metadata: { email_verified: true }, ...extra });
const saved = { ...process.env };

beforeEach(() => {
  process.env.STUDIO_SESSION_SECRET = secretA; process.env.STUDIO_EMAIL = owner;
  process.env.GOOGLE_CLIENT_ID = 'client-id'; process.env.GOOGLE_CLIENT_SECRET = 'client-secret';
  forgetAccessTokens();
});
afterEach(() => { process.env = { ...saved }; });

describe('studio_drive cookie', () => {
  test('round trips and hides the refresh token', () => {
    const sealed = sealDriveSession(session());
    assert.match(sealed, /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
    assert.ok(!sealed.includes('refresh-token-1'));
    assert.deepEqual(openDriveSession(sealed, now), session());
  });

  test('two cookies of the same session differ (random iv)', () => {
    assert.notEqual(sealDriveSession(session()), sealDriveSession(session()));
  });

  test('every tampered part is rejected', () => {
    const parts = sealDriveSession(session()).split('.');
    const flip = (value: string) => (value[0] === 'A' ? 'B' : 'A') + value.slice(1);
    for (let index = 1; index < 4; index += 1) {
      const copy = [...parts]; copy[index] = flip(copy[index]);
      assert.equal(openDriveSession(copy.join('.'), now), null, `part ${index}`);
    }
    assert.equal(openDriveSession(['v2', ...parts.slice(1)].join('.'), now), null);
    assert.equal(openDriveSession(parts.slice(0, 3).join('.'), now), null);
    assert.equal(openDriveSession(parts.join('.') + 'x', now), null);
    assert.equal(openDriveSession('', now), null);
    assert.equal(openDriveSession(undefined, now), null);
  });

  test('a cookie made with another key is rejected', () => {
    const sealed = sealDriveSession(session());
    process.env.STUDIO_SESSION_SECRET = secretB;
    assert.equal(openDriveSession(sealed, now), null);
  });

  test('an expired cookie is rejected, the expiry is absolute', () => {
    const sealed = sealDriveSession(session());
    assert.ok(openDriveSession(sealed, now + 12 * 3600 * 1000 - 1));
    assert.equal(openDriveSession(sealed, now + 12 * 3600 * 1000), null);
  });

  test('refuses to seal or open without a long enough secret', () => {
    const sealed = sealDriveSession(session());
    process.env.STUDIO_SESSION_SECRET = 'short';
    assert.throws(() => sealDriveSession(session()));
    assert.equal(openDriveSession(sealed, now), null);
  });
});

describe('owner checks', () => {
  test('the owner with valid claims is accepted', () => {
    assert.deepEqual(ownerFromClaims(claims(), now), { email: owner, userId: 'user-1' });
    assert.deepEqual(ownerFromClaims(claims({ email: 'OWNER@example.test ' }), now)?.email, owner);
  });

  test('another e-mail is refused', () => {
    assert.equal(ownerFromClaims(claims({ email: 'someone@example.test' }), now), null);
    assert.equal(ownerFromClaims(claims({ email: undefined }), now), null);
  });

  test('without a configured owner nobody is accepted', () => {
    delete process.env.STUDIO_EMAIL;
    assert.equal(ownerFromClaims(claims(), now), null);
  });

  test('expired, missing or unverified claims are refused', () => {
    assert.equal(ownerFromClaims(claims({ exp: now / 1000 - 1 }), now), null);
    assert.equal(ownerFromClaims(claims({ exp: undefined }), now), null);
    assert.equal(ownerFromClaims(claims({ sub: '' }), now), null);
    assert.equal(ownerFromClaims(claims({ user_metadata: { email_verified: false } }), now), null);
    assert.equal(ownerFromClaims(null, now), null);
  });

  test('the cookie must belong to the same Supabase user and to the owner', () => {
    const sealed = sealDriveSession(session());
    assert.equal(ownerFromSession(claims(), sealed, now)?.refreshToken, 'refresh-token-1');
    assert.equal(ownerFromSession(claims({ sub: 'user-2' }), sealed, now), null);
    assert.equal(ownerFromSession(claims(), sealDriveSession(session({ email: 'someone@example.test' })), now), null);
    assert.equal(ownerFromSession(claims(), undefined, now), null);
    assert.equal(ownerFromSession(claims(), sealed, now + 13 * 3600 * 1000), null);
  });
});

type Call = { url: string; body: string };
const googleFetch = (responses: { status?: number; body: unknown }[], calls: Call[] = []) => {
  let index = 0;
  const fn = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), body: String(init?.body ?? '') });
    const next = responses[Math.min(index++, responses.length - 1)];
    return new Response(JSON.stringify(next.body), { status: next.status ?? 200 });
  };
  return fn as typeof fetch;
};

describe('Google access token', () => {
  test('refreshes, caches until five minutes before the end, then renews', async () => {
    const calls: Call[] = [];
    const fetchFn = googleFetch([{ body: { access_token: 'at-1', expires_in: 3600 } }, { body: { access_token: 'at-2', expires_in: 3600 } }], calls);
    assert.equal(await accessTokenFor('rt', { fetch: fetchFn, now }), 'at-1');
    assert.equal(await accessTokenFor('rt', { fetch: fetchFn, now: now + 3000 * 1000 }), 'at-1');
    assert.equal(calls.length, 1);
    assert.equal(await accessTokenFor('rt', { fetch: fetchFn, now: now + 3301 * 1000 }), 'at-2');
    assert.equal(calls.length, 2);
    const form = new URLSearchParams(calls[0].body);
    assert.equal(form.get('grant_type'), 'refresh_token'); assert.equal(form.get('refresh_token'), 'rt'); assert.equal(form.get('client_id'), 'client-id');
    assert.equal(calls[0].url, 'https://oauth2.googleapis.com/token');
  });

  test('force asks for a new token', async () => {
    const fetchFn = googleFetch([{ body: { access_token: 'at-1', expires_in: 3600 } }, { body: { access_token: 'at-2', expires_in: 3600 } }]);
    await accessTokenFor('rt', { fetch: fetchFn, now });
    assert.equal(await accessTokenFor('rt', { fetch: fetchFn, now, force: true }), 'at-2');
  });

  test('two refresh tokens do not share an access token', async () => {
    const fetchFn = googleFetch([{ body: { access_token: 'at-1', expires_in: 3600 } }, { body: { access_token: 'at-2', expires_in: 3600 } }]);
    assert.equal(await accessTokenFor('rt-a', { fetch: fetchFn, now }), 'at-1');
    assert.equal(await accessTokenFor('rt-b', { fetch: fetchFn, now }), 'at-2');
  });

  test('concurrent callers share one request', async () => {
    const calls: Call[] = [];
    const fetchFn = googleFetch([{ body: { access_token: 'at-1', expires_in: 3600 } }], calls);
    const tokens = await Promise.all([accessTokenFor('rt', { fetch: fetchFn, now }), accessTokenFor('rt', { fetch: fetchFn, now })]);
    assert.deepEqual(tokens, ['at-1', 'at-1']); assert.equal(calls.length, 1);
  });

  test('invalid_grant is an AuthError (401) and nothing is kept', async () => {
    const fetchFn = googleFetch([{ status: 400, body: { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' } }]);
    await assert.rejects(accessTokenFor('rt', { fetch: fetchFn, now }), (error: unknown) => error instanceof AuthError && error.status === 401 && !/rt|expired/.test(error.message));
    const ok = googleFetch([{ body: { access_token: 'at-9', expires_in: 3600 } }]);
    assert.equal(await accessTokenFor('rt', { fetch: ok, now }), 'at-9');
  });

  test('another Google error is a 502 and a network error too', async () => {
    await assert.rejects(accessTokenFor('rt', { fetch: googleFetch([{ status: 500, body: {} }]), now }), (error: unknown) => (error as { status?: number }).status === 502);
    const broken = (async () => { throw new Error('down'); }) as unknown as typeof fetch;
    await assert.rejects(accessTokenFor('rt', { fetch: broken, now }), (error: unknown) => (error as { status?: number }).status === 502);
  });

  test('a missing Google client is a 503', async () => {
    delete process.env.GOOGLE_CLIENT_SECRET;
    await assert.rejects(accessTokenFor('rt', { fetch: googleFetch([{ body: {} }]), now }), (error: unknown) => (error as { status?: number }).status === 503);
  });
});

describe('Google account and revoke', () => {
  test('reads the account e-mail from Drive about.get, lowercased', async () => {
    const calls: Call[] = [];
    assert.equal(await driveAccountEmail('at', googleFetch([{ body: { user: { emailAddress: 'Owner@Example.test' } } }], calls)), owner);
    assert.match(calls[0].url, /drive\/v3\/about\?fields=user\(emailAddress\)/);
    assert.equal(await driveAccountEmail('at', googleFetch([{ status: 403, body: {} }])), '');
    assert.equal(await driveAccountEmail('at', googleFetch([{ body: {} }])), '');
  });

  test('revoke posts the token and never throws', async () => {
    const calls: Call[] = [];
    await revokeRefreshToken('rt', googleFetch([{ body: {} }], calls));
    assert.equal(calls[0].url, 'https://oauth2.googleapis.com/revoke');
    assert.equal(new URLSearchParams(calls[0].body).get('token'), 'rt');
    await revokeRefreshToken('rt', (async () => { throw new Error('down'); }) as unknown as typeof fetch);
  });
});
