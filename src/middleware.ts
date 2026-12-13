import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/alerts", "/settings", "/profile"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const needsAuth = PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (!needsAuth || request.cookies.get("mercato_session")?.value) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/alerts/:path*", "/settings/:path*", "/profile/:path*"],
};
