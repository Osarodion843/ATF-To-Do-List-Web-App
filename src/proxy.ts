import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const PROTECTED_PREFIX = "/lists";
const AUTH_PAGES = ["/login", "/signup"];

/**
 * Runs before every page request: refreshes the Supabase session, keeps
 * signed-out visitors out of /lists, and keeps signed-in users off the auth
 * pages. The (app) layout checks the session again as defence in depth.
 */
export async function proxy(request: NextRequest) {
  const { response, claims } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtected =
    pathname === PROTECTED_PREFIX ||
    pathname.startsWith(`${PROTECTED_PREFIX}/`);

  if (!claims && isProtected) return redirectTo("/login", request, response);
  if (claims && AUTH_PAGES.includes(pathname)) {
    return redirectTo("/lists", request, response);
  }
  return response;
}

/** Redirects while keeping any refreshed session cookies. */
function redirectTo(path: string, request: NextRequest, from: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Every page, but not API routes, Next.js internals or static files.
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|sw\\.js$|manifest\\.webmanifest$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
