import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const protectedPaths = ["/chat", "/import", "/dashboard"];
const authPaths = ["/login", "/register"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  // For protected routes, check if user has token cookie
  // Note: Primary auth check is client-side (localStorage).
  // This proxy provides an optimistic redirect for users without cookies.
  if (protectedPaths.some((p) => pathname.startsWith(p))) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  // If user has token and tries to access auth pages, redirect to chat
  if (authPaths.some((p) => pathname.startsWith(p))) {
    if (token) {
      return NextResponse.redirect(new URL("/chat", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/chat/:path*", "/import/:path*", "/dashboard/:path*", "/login", "/register"],
};
