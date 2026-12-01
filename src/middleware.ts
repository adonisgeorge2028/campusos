import { NextResponse, type NextRequest } from "next/server";

/**
 * The owner console is intentionally unlisted. This middleware:
 *   * returns 404 for the old public /admin path,
 *   * marks the private /ops/<key> surface as non-indexable, and
 *   * prevents shared caches from storing either response.
 *
 * Access is still checked again in the page and in every API route. The
 * middleware is a privacy layer, not the authorization boundary.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLegacyAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const isPrivateConsole = pathname.startsWith("/ops/");

  if (!isLegacyAdmin && !isPrivateConsole) {
    return NextResponse.next();
  }

  const response = isLegacyAdmin
    ? new NextResponse("Not found", { status: 404 })
    : NextResponse.next();

  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/ops/:path*"],
};
