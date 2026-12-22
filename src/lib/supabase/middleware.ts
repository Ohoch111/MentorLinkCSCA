import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export type UserRole = "student" | "mentor" | "owner";

export function roleHomePath(role: UserRole): string {
  if (role === "owner") return "/admin";
  if (role === "mentor") return "/mentor";
  return "/dashboard";
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isAuthPage = pathname === "/login";
  const isCallback = pathname.startsWith("/auth/");
  const isCron = pathname.startsWith("/api/cron/");

  if (isCallback || isCron) {
    return response;
  }

  if (!user) {
    if (isAuthPage) return response;
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role: UserRole = (profile?.role as UserRole) ?? "student";

  if (pathname === "/" || isAuthPage) {
    return NextResponse.redirect(new URL(roleHomePath(role), request.url));
  }

  if (pathname.startsWith("/admin") && role !== "owner") {
    return NextResponse.redirect(new URL(roleHomePath(role), request.url));
  }

  if (pathname.startsWith("/mentor") && role === "student") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}
