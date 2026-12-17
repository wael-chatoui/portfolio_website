import { NextResponse, type NextRequest } from 'next/server';
import { analyticsExclusionCookie, analyticsPreferenceMaxAge } from '@/lib/analytics-policy';
import { configured, emailMatches } from '@/lib/studio';
import { accessTokenFor, driveAccountEmail, driveCookieName, driveSessionMaxAge, revokeRefreshToken, sealDriveSession } from '@/lib/studio-drive-session';
import { supabaseServer, type CookieWrite } from '@/lib/studio-auth';

export const dynamic = 'force-dynamic';

/** Back from Google through Supabase: only the owner's account gets a Drive session. No redirect target is read from the request. */
export async function GET(request: NextRequest) {
  const writes: CookieWrite[] = [];
  const supabase = supabaseServer(() => request.cookies.getAll().map(({ name, value }) => ({ name, value })), list => { writes.push(...list); });
  const finish = (reason: string | null) => {
    const response = NextResponse.redirect(new URL(reason ? `/studio?erreur=${reason}` : '/studio', request.nextUrl.origin));
    writes.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  };
  const refuse = async (reason: string, refreshToken?: string) => {
    if (refreshToken) await revokeRefreshToken(refreshToken);
    try { await supabase?.auth.signOut({ scope: 'global' }); } catch { /* the cookies are dropped below */ }
    const response = finish(reason);
    response.cookies.set(driveCookieName, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
    return response;
  };
  const code = request.nextUrl.searchParams.get('code');
  if (!supabase || !configured() || !code || code.length > 2048) return finish('echec');
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  const user = data?.user; const session = data?.session;
  if (error || !user || !session) return finish('echec');
  const refreshToken = session.provider_refresh_token || '';
  const verified = user.user_metadata?.email_verified === true || user.identities?.some(identity => identity.identity_data?.email_verified === true) === true;
  if (!user.email || !verified || !emailMatches(user.email)) return refuse('refuse', refreshToken);
  if (!refreshToken) return refuse('jeton');
  let account = '';
  try { account = await driveAccountEmail(await accessTokenFor(refreshToken)); } catch { return refuse('jeton', refreshToken); }
  if (!emailMatches(account)) return refuse('refuse', refreshToken);
  const response = finish(null);
  response.cookies.set(driveCookieName, sealDriveSession({ refreshToken, expiresAt: Date.now() + driveSessionMaxAge * 1000, userId: user.id, email: user.email.toLowerCase() }), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: driveSessionMaxAge });
  response.cookies.set(analyticsExclusionCookie, '1', { secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: analyticsPreferenceMaxAge });
  return response;
}
