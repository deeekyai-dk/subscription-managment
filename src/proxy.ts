import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const STEP_COOKIE = "subnex_step";

/** Pages anyone can open without signing in. */
const PUBLIC = ["/signin", "/start", "/signup", "/auth", "/invite", "/forgot", "/privacy"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const sb = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    },
  );

  // Refreshes the session cookie when needed; must run before any redirect.
  const { data } = await sb.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC.some((p) => path === p || path.startsWith(p + "/"));

  if (!signedIn && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/signin";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  if (signedIn) {
    const target = signedInTarget(request, path);
    if (target && target !== path + request.nextUrl.search) {
      const url = request.nextUrl.clone();
      const [p, q] = target.split("?");
      url.pathname = p;
      url.search = q ? `?${q}` : "";
      return NextResponse.redirect(url);
    }
  }
  return response;
}

/**
 * Where a signed-in person should go instead of a sign-in or sign-up page.
 * Back from an onboarding step lands on these pages, so send them to their
 * current step rather than straight to the dashboard.
 */
function signedInTarget(request: NextRequest, path: string): string | null {
  const q = request.nextUrl.searchParams;
  const raw = request.cookies.get(STEP_COOKIE)?.value;
  const saved = raw ? decodeURIComponent(raw) : "";
  const step = /^\/onboarding\/[a-z]+$/.test(saved) ? saved : null;

  if (path === "/" || path === "/signin") {
    const next = q.get("next");
    if (next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) return next;
    return step ?? "/dashboard";
  }
  if (path === "/signup" || path === "/verify") {
    const flow = q.get("flow");
    const token = q.get("token");
    if (flow === "invite" && token && /^[\w-]+$/.test(token)) return `/invite/${token}?accept=1`;
    if (flow === "join") return q.get("code") === "1" ? "/onboarding/code" : step === "/onboarding/waiting" ? step : "/onboarding/join";
    return step && step !== "/onboarding/join" && step !== "/onboarding/code" && step !== "/onboarding/waiting" ? step : "/onboarding/company";
  }
  return null;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
