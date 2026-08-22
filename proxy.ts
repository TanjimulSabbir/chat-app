import { NextRequest, NextResponse } from "next/server";

const TOKEN_COOKIE = "pc_token";

export function proxy(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const { pathname, search } = request.nextUrl;

  const isChatRoute = pathname === "/chat" || pathname.startsWith("/chat/");
  const isLoginRoute = pathname === "/login";

  if (isChatRoute && !token) {
    const loginUrl = request.nextUrl.clone();

    loginUrl.pathname = "/login";
    loginUrl.search = "";

    loginUrl.searchParams.set("next", `${pathname}${search}`);

    return NextResponse.redirect(loginUrl);
  }

  if (isLoginRoute && token) {
    const chatUrl = request.nextUrl.clone();

    chatUrl.pathname = "/chat";
    chatUrl.search = "";

    return NextResponse.redirect(chatUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/chat", "/chat/:path*", "/login"],
};
