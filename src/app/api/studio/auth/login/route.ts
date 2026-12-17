import { NextResponse, type NextRequest } from 'next/server';
import { configured, devAuthEnabled, ownerEmail } from '@/lib/studio';
import { driveScope } from '@/lib/studio-drive-session';
import { supabaseServer, type CookieWrite } from '@/lib/studio-auth';

export const dynamic = 'force-dynamic';
const back = (request: NextRequest, reason: string) => NextResponse.redirect(new URL(`/studio?erreur=${reason}`, request.nextUrl.origin));

/** Starts the Google sign-in through Supabase (PKCE). The code verifier cookie is set on the redirect. */
export async function GET(request: NextRequest) {
  if (devAuthEnabled()) return NextResponse.redirect(new URL('/studio', request.nextUrl.origin));
  const writes: CookieWrite[] = [];
  const supabase = supabaseServer(() => request.cookies.getAll().map(({ name, value }) => ({ name, value })), list => { writes.push(...list); });
  if (!supabase || !configured() || !ownerEmail() || !process.env.STUDIO_DRIVE_ROOT_ID) return back(request, 'config');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${request.nextUrl.origin}/api/studio/auth/callback`, scopes: driveScope, skipBrowserRedirect: true, queryParams: { access_type: 'offline', prompt: 'consent', login_hint: ownerEmail() } },
  });
  if (error || !data?.url) return back(request, 'echec');
  const response = NextResponse.redirect(data.url);
  writes.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
