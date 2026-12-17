import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";

/**
 * Landing point for links in auth emails and for Google / Microsoft sign-in.
 * Exchanges the code (or email token) for a session, then continues the flow.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const sb = await serverSupabase();

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let error: string | null = null;
  if (code) {
    const r = await sb.auth.exchangeCodeForSession(code);
    error = r.error?.message ?? null;
  } else if (tokenHash && type) {
    const r = await sb.auth.verifyOtp({ token_hash: tokenHash, type });
    error = r.error?.message ?? null;
  } else {
    error = url.searchParams.get("error_description") ?? "This sign-in link is not valid.";
  }

  const dest = new URL(error ? "/signin" : next, url.origin);
  if (error) dest.searchParams.set("error", error);
  return NextResponse.redirect(dest);
}

function safeNext(n: string | null) {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
}
