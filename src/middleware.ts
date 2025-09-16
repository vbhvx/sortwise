import { NextResponse, type NextRequest } from 'next/server';
import { clerkMiddleware } from '@clerk/nextjs/server';
import { decideRoute, isSameOrigin } from '@/lib/flow/routes';
import { clerkConfigured } from '@/lib/flow/clerk';

// Identity is Clerk's. This middleware only applies the flow rules: login redirect, signed-in users off
// sign-in/sign-up, unknown URLs, and a same-origin check on state-changing API calls. Onboarding and
// deactivation gates need the database, so they run in the route-group layouts (src/app/(app)/layout.tsx).

type AuthFn = { (): Promise<{ userId: string | null }>; protect: () => Promise<unknown> };

async function handle(req: NextRequest, getAuth: AuthFn | null) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/api/')) {
    const bearer = req.headers.get('authorization')?.startsWith('Bearer sw_');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !bearer) {
      if (!isSameOrigin(req.headers.get('origin'), req.headers.get('host'))) {
        return NextResponse.json({ error: 'Cross-site request refused' }, { status: 403 });
      }
    }
    if (bearer || !getAuth) return NextResponse.next(); // key checked in the route; no Clerk: route returns 401
    await getAuth.protect();
    return NextResponse.next();
  }

  const signedIn = getAuth ? Boolean((await getAuth()).userId) : false;
  const d = decideRoute(pathname, signedIn);
  switch (d.action) {
    case 'rewrite':
      return NextResponse.rewrite(new URL(d.to, req.url));
    case 'redirect':
      return NextResponse.redirect(new URL(d.to, req.url));
    case 'protect':
      if (getAuth) {
        await getAuth.protect();
        return NextResponse.next();
      }
      return NextResponse.redirect(new URL(`/sign-in?redirect_url=${encodeURIComponent(pathname + req.nextUrl.search)}`, req.url));
    default:
      return NextResponse.next();
  }
}

const withClerk = clerkConfigured()
  ? clerkMiddleware(async (auth, req) => handle(req, auth as unknown as AuthFn))
  : null;

export default function middleware(req: NextRequest, event: any) {
  return withClerk ? withClerk(req, event) : handle(req, null);
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
