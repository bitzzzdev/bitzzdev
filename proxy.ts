import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { maintenanceMiddleware } from '@/lib/maintenance';

const DASH_LOGIN_PATH = '/dash/login';

function hasAuthToken(request: NextRequest): boolean {
  const cookieHeader = request.headers.get('cookie') || '';
  return cookieHeader
    .split(';')
    .map(c => c.trim())
    .some(c => c.startsWith('auth-token='));
}

export async function proxy(request: NextRequest) {
  const maintenanceResponse = maintenanceMiddleware(request);
  if (maintenanceResponse) {
    return maintenanceResponse;
  }

  const pathname = request.nextUrl.pathname;

  // Protect /dash routes except the login page itself
  const isDashPath = pathname === '/dash' || pathname.startsWith('/dash/');
  if (isDashPath && pathname !== DASH_LOGIN_PATH && !hasAuthToken(request)) {
    const loginUrl = new URL(DASH_LOGIN_PATH, request.url);
    loginUrl.searchParams.set('callback', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.svg$|.*\\.ico$|public/).*)',
  ],
};
