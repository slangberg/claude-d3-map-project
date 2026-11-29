import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Convenience only: send signed-out visitors to the sign-in page instead of
 * letting editor pages fail. This checks that a session cookie exists, not
 * that it's valid. The real checks are in each route and page (src/lib/authz.ts).
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(signIn);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/maps/new", "/maps/:id/edit"],
};
