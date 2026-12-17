import { NextResponse, type NextRequest } from 'next/server';
import { analyticsExclusionCookie, analyticsPreferenceMaxAge } from '@/lib/analytics-policy';
import { configured, cookieName, devAuthEnabled, makeSession, sameOrigin } from '@/lib/studio';
import { driveCookieName, openDriveSession, revokeRefreshToken } from '@/lib/studio-drive-session';

export const dynamic = 'force-dynamic';
const secure = () => process.env.NODE_ENV === 'production';

/** Local mode only: opens the development session (STUDIO_DEV_AUTH=1, never in production). */
export async function POST(request: NextRequest) {
  if (!devAuthEnabled() || !configured()) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Requête refusée' }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookieName, makeSession(), { httpOnly: true, secure: secure(), sameSite: 'lax', path: '/', maxAge: 43200 });
  response.cookies.set(analyticsExclusionCookie, '1', { secure: secure(), sameSite: 'lax', path: '/', maxAge: analyticsPreferenceMaxAge });
  return response;
}

/** Sign-out: forgets the session cookie and revokes the Google refresh token (best effort), which also ends the sessions of the other devices. */
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Requête refusée' }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  const stored = openDriveSession(request.cookies.get(driveCookieName)?.value);
  if (stored) await revokeRefreshToken(stored.refreshToken);
  for (const name of [driveCookieName, cookieName]) response.cookies.set(name, '', { httpOnly: true, secure: secure(), sameSite: 'lax', path: '/', maxAge: 0 });
  return response;
}
