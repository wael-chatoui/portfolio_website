import { NextResponse, type NextRequest } from 'next/server';
import { analyticsExclusionCookie, analyticsPreferenceMaxAge } from '@/lib/analytics-policy';
import { configured, devAuthEnabled, emailMatches } from '@/lib/studio';
import { accessTokenFor, driveAccountEmail, driveCookieName, driveSessionMaxAge, revokeRefreshToken, sealDriveSession } from '@/lib/studio-drive-session';
import { finishLogin, loginCookieName, loginCookiePath } from '@/lib/studio-google-login';

export const dynamic = 'force-dynamic';

/** Back from Google: only the owner's account gets a session. No redirect target is read from the request. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const secure = process.env.NODE_ENV === 'production';
  const finish = (reason: string | null) => {
    const response = NextResponse.redirect(new URL(reason ? `/studio?erreur=${reason}` : '/studio', origin));
    response.cookies.set(loginCookieName, '', { httpOnly: true, secure, sameSite: 'lax', path: loginCookiePath, maxAge: 0 });
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  };
  if (devAuthEnabled() || !configured()) return finish('echec');
  const query = request.nextUrl.searchParams;
  const result = await finishLogin({ origin, code: query.get('code'), state: query.get('state'), cookie: request.cookies.get(loginCookieName)?.value });
  if (!result.ok) {
    if (result.refreshToken) await revokeRefreshToken(result.refreshToken);
    return finish(result.reason);
  }
  const { refreshToken, userId, email } = result;
  const refuse = async (reason: string) => { await revokeRefreshToken(refreshToken); return finish(reason); };
  let account: string | null;
  try { account = await driveAccountEmail(await accessTokenFor(refreshToken)); } catch { return refuse('jeton'); }
  if (account === null) return refuse('drive');
  if (!emailMatches(account)) return refuse('refuse');
  const response = finish(null);
  response.cookies.set(driveCookieName, sealDriveSession({ refreshToken, expiresAt: Date.now() + driveSessionMaxAge * 1000, userId, email }), { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: driveSessionMaxAge });
  response.cookies.set(analyticsExclusionCookie, '1', { secure, sameSite: 'lax', path: '/', maxAge: analyticsPreferenceMaxAge });
  return response;
}
