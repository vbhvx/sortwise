import { NextResponse } from 'next/server';
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isPublicRoute = createRouteMatcher(['/sign-in(.*)', '/sign-up(.*)']);

// The standard public pages are static siblings of the landing, open to everyone;
// next.config.mjs rewrites them to public/landing/<page>.html.
const STATIC_PAGES = new Set(['/explore', '/pricing', '/docs', '/about', '/contact']);

// Signed-out visitors get the static landing page at "/".
export default clerkMiddleware(async (auth, req) => {
  if (STATIC_PAGES.has(req.nextUrl.pathname)) {
    return NextResponse.next();
  }
  if (req.nextUrl.pathname === '/') {
    const { userId } = await auth();
    if (!userId) return NextResponse.rewrite(new URL('/landing/index.html', req.url));
  }
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
