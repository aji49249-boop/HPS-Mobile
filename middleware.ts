import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth;
  const role = (req.auth?.user as any)?.role as string | undefined;

  const isAuthPage = pathname.startsWith("/login");
  const isProtected = pathname.startsWith("/dashboard");

  if (isAuthPage) {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL(homeFor(role), req.url));
    }
    return NextResponse.next();
  }

  if (isProtected) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (pathname.startsWith("/dashboard/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL(homeFor(role), req.url));
    }
    if (
      pathname.startsWith("/dashboard/kordinator") &&
      role !== "KORDINATOR" &&
      role !== "ADMIN"
    ) {
      return NextResponse.redirect(new URL(homeFor(role), req.url));
    }
    if (pathname.startsWith("/dashboard/hps") && role !== "HPS" && role !== "ADMIN") {
      return NextResponse.redirect(new URL(homeFor(role), req.url));
    }
  }

  return NextResponse.next();
});

function homeFor(role?: string) {
  if (role === "ADMIN") return "/dashboard/admin";
  if (role === "KORDINATOR") return "/dashboard/kordinator";
  if (role === "HPS") return "/dashboard/hps";
  return "/login";
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
