import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from "@/lib/adminSession";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const signedIn = await isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);

  const isAdminRoute = path.startsWith("/admin");
  const isLoginRoute = path === "/admin/login";

  // If trying to access admin routes (except login) without a valid session, redirect to login
  if (isAdminRoute && !isLoginRoute && !signedIn) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  // If already signed in and trying to access login, redirect to dashboard
  if (isLoginRoute && signedIn) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/admin"],
};
