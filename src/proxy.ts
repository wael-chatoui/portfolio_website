import { NextResponse, type NextRequest } from 'next/server';
import { devAuthEnabled } from '@/lib/studio';
import { supabaseServer } from '@/lib/studio-auth';

// Keeps the Supabase session fresh: cookies cannot be set from Server Components, so the tokens are renewed here and copied onto the response.
// It enforces nothing: every page and route checks the owner itself (getOwner).
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (devAuthEnabled()) return response;
  const supabase = supabaseServer(() => request.cookies.getAll().map(({ name, value }) => ({ name, value })), (list, headers) => {
    list.forEach(({ name, value }) => request.cookies.set(name, value));
    response = NextResponse.next({ request });
    list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
  });
  if (!supabase) return response;
  try { await supabase.auth.getClaims(); } catch { /* the routes answer for themselves */ }
  return response;
}

export const config = { matcher: ['/studio/:path*', '/api/studio/:path*'] };
