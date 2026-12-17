import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { finishLogin, startLogin } from '../src/lib/studio-google-login';
import { driveScope, openSealed } from '../src/lib/studio-drive-session';

// Fictional addresses and tokens only.
const owner = 'owner@example.test'; const origin = 'https://studio.example.test'; const now = 1_800_000_000_000;
const saved = { ...process.env };
beforeEach(() => {
  process.env.STUDIO_SESSION_SECRET = 'a'.repeat(40); process.env.STUDIO_EMAIL = owner;
  process.env.GOOGLE_CLIENT_ID = 'client-id'; process.env.GOOGLE_CLIENT_SECRET = 'client-secret';
});
afterEach(() => { process.env = { ...saved }; });

const idToken = (claims: Record<string, unknown>) => ['e30', Buffer.from(JSON.stringify(claims)).toString('base64url'), 'signature'].join('.');
/** One sign-in, with the answer of Google changed by `claims` and `body`. */
async function attempt(change: { claims?: Record<string, unknown>; body?: Record<string, unknown>; status?: number; input?: Partial<Parameters<typeof finishLogin>[0]> } = {}) {
  const { url, cookie } = startLogin(origin, now);
  const asked = new URL(url).searchParams;
  const calls: URLSearchParams[] = [];
  const answer = { refresh_token: 'rt-1', access_token: 'at-1', scope: `openid https://www.googleapis.com/auth/userinfo.email ${driveScope}`, id_token: idToken({ iss: 'https://accounts.google.com', aud: 'client-id', exp: now / 1000 + 3600, sub: 'user-1', email: owner, email_verified: true, nonce: asked.get('nonce'), ...change.claims }), ...change.body };
  const fetchFn = (async (_: unknown, init?: RequestInit) => { calls.push(new URLSearchParams(String(init?.body))); return new Response(JSON.stringify(answer), { status: change.status ?? 200 }); }) as typeof fetch;
  const result = await finishLogin({ origin, code: 'code-1', state: asked.get('state'), cookie, fetch: fetchFn, now, ...change.input });
  return { result, calls, asked, cookie, url };
}

describe('Google sign-in', () => {
  test('asks Google for Drive, offline access, and a proof tied to the browser', async () => {
    const { url, asked, cookie } = await attempt();
    assert.ok(url.startsWith('https://accounts.google.com/o/oauth2/v2/auth?'));
    assert.equal(asked.get('redirect_uri'), origin + '/api/studio/auth/callback');
    assert.deepEqual([asked.get('response_type'), asked.get('access_type'), asked.get('prompt'), asked.get('client_id'), asked.get('login_hint')], ['code', 'offline', 'consent', 'client-id', owner]);
    assert.equal(asked.get('scope'), `openid email ${driveScope}`);
    const login = openSealed('studio-login', cookie);
    assert.equal(asked.get('code_challenge'), createHash('sha256').update(String(login?.verifier)).digest('base64url'));
    for (const hidden of [String(login?.verifier), 'client-secret']) assert.ok(!url.includes(hidden) && !cookie.includes(hidden));
    assert.notEqual(startLogin(origin, now).url, url);
  });

  test('the owner gets a session and the code is exchanged with the verifier', async () => {
    const { result, calls, cookie } = await attempt();
    assert.deepEqual(result, { ok: true, refreshToken: 'rt-1', userId: 'user-1', email: owner });
    assert.equal(calls[0].get('grant_type'), 'authorization_code');
    assert.equal(calls[0].get('code_verifier'), openSealed('studio-login', cookie)?.verifier);
    assert.equal(calls[0].get('redirect_uri'), origin + '/api/studio/auth/callback');
    assert.equal((await attempt({ claims: { email: 'OWNER@example.test', email_verified: 'true', iss: 'accounts.google.com' } })).result.ok, true);
  });

  test('a wrong state, cookie or code never reaches Google', async () => {
    const other = startLogin(origin, now).cookie;
    for (const input of [{ state: 'x' }, { state: null }, { state: '' }, { cookie: undefined }, { cookie: 'v1.a.b.c' }, { cookie: other }, { code: null }, { code: 'c'.repeat(2049) }, { now: now + 10 * 60 * 1000 }]) {
      const { result, calls } = await attempt({ input });
      assert.deepEqual(result, { ok: false, reason: 'echec' }, JSON.stringify(input));
      assert.equal(calls.length, 0);
    }
  });

  test('another account is refused, and its token is handed back to be revoked', async () => {
    for (const claims of [{ email: 'someone@example.test' }, { email: undefined }, { email_verified: false }, { email_verified: undefined }]) {
      assert.deepEqual((await attempt({ claims })).result, { ok: false, reason: 'refuse', refreshToken: 'rt-1' });
    }
    delete process.env.STUDIO_EMAIL;
    assert.equal((await attempt()).result.ok, false);
  });

  test('an identity token that is not for this sign-in is refused', async () => {
    for (const claims of [{ iss: 'https://evil.example' }, { aud: 'other-client' }, { exp: now / 1000 }, { nonce: 'other' }, { nonce: undefined }, { sub: '' }]) {
      assert.deepEqual((await attempt({ claims })).result, { ok: false, reason: 'echec', refreshToken: 'rt-1' }, JSON.stringify(claims));
    }
    for (const id_token of [undefined, 'a.b', 'a.%%%.c', idToken([] as never)]) assert.equal((await attempt({ body: { id_token } })).result.ok, false);
  });

  test('Drive left unticked or no refresh token asks to accept everything', async () => {
    assert.deepEqual((await attempt({ body: { scope: 'openid' } })).result, { ok: false, reason: 'jeton', refreshToken: 'rt-1' });
    assert.deepEqual((await attempt({ body: { scope: driveScope + '.file' } })).result, { ok: false, reason: 'jeton', refreshToken: 'rt-1' });
    assert.deepEqual((await attempt({ body: { refresh_token: undefined } })).result, { ok: false, reason: 'jeton' });
  });

  test('an error from Google or the network is a plain failure', async () => {
    assert.deepEqual((await attempt({ status: 400, body: { error: 'invalid_grant' } })).result, { ok: false, reason: 'echec' });
    const broken = (async () => { throw new Error('down'); }) as unknown as typeof fetch;
    assert.deepEqual((await attempt({ input: { fetch: broken } })).result, { ok: false, reason: 'echec' });
  });
});
