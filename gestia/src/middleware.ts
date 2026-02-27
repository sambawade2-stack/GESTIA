import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes publiques (accessibles sans login)
const PUBLIC_ROUTES = ['/login', '/setup'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Ignorer les fichiers statiques et API routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Vérifier si c'est une route publique
  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname.startsWith(route));

  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Vérifier l'authentification via cookie
  const token = request.cookies.get('gestia_token');
  const userCookie = request.cookies.get('gestia_user');

  if (!token || !userCookie) {
    // Rediriger vers login si non authentifié
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Vérifier que l'utilisateur est actif
  try {
    const user = JSON.parse(userCookie.value);
    if (!user.isActive) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      // Supprimer les cookies d'un utilisateur inactif
      response.cookies.delete('gestia_token');
      response.cookies.delete('gestia_user');
      return response;
    }
  } catch (error) {
    console.error('Erreur parsing user cookie:', error);
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('gestia_token');
    response.cookies.delete('gestia_user');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.svg$).*)',
  ],
};
