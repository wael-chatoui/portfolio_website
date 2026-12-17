import { NextResponse, type NextRequest } from 'next/server';
import { configured, devAuthEnabled, ownerEmail } from '@/lib/studio';
import { googleClientConfigured, loginCookieName, loginCookiePath, loginMaxAge, startLogin } from '@/lib/studio-google-login';

export const dynamic = 'force-dynamic';

/** Starts the Google sign-in. */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  if (devAuthEnabled()) return NextResponse.redirect(new URL('/studio', origin));
  if (!configured() || !ownerEmail() || !googleClientConfigured() || !process.env.STUDIO_DRIVE_ROOT_ID) return NextResponse.redirect(new URL('/studio?erreur=config', origin));
  const { url, cookie } = startLogin(origin);
  const response = NextResponse.redirect(url);
  response.cookies.set(loginCookieName, cookie, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: loginCookiePath, maxAge: loginMaxAge });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
