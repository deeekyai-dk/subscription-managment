import { supabase } from "@/lib/supabase/client";

export type Flow = "create" | "join" | "invite";

export type Membership = {
  company_id: string;
  company_name: string;
  domain: string | null;
  role: "owner" | "admin" | "finance" | "manager" | "employee";
  status: "active" | "pending";
  requested_role: string | null;
  member_count: number;
  setup: Record<string, unknown>;
  created_at: string;
};

/** Where to continue after the email is verified, by flow. */
export function afterVerify(flow: Flow, token?: string | null) {
  if (flow === "create") return "/onboarding/company";
  if (flow === "invite" && token) return `/invite/${token}?accept=1`;
  return "/onboarding/join";
}

export function callbackUrl(next: string) {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

/** Asks Supabase which social providers are switched on, so a disabled one shows a clear message
 *  instead of sending the browser to Supabase's raw "provider is not enabled" error page. */
async function providerEnabled(provider: "google" | "azure") {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
    });
    if (!res.ok) return true;
    const settings = (await res.json()) as { external?: Record<string, boolean> };
    return settings.external?.[provider] !== false;
  } catch {
    return true;
  }
}

export async function signInWith(provider: "google" | "azure", next: string) {
  if (!(await providerEnabled(provider))) {
    const name = provider === "google" ? "Google" : "Microsoft";
    return `${name} sign-in isn’t switched on for Subnex yet. Use your work email and password for now.`;
  }
  const { error } = await supabase().auth.signInWithOAuth({
    provider,
    options: { redirectTo: callbackUrl(next), scopes: provider === "azure" ? "email" : undefined },
  });
  return error ? friendlyError(error.message) : null;
}

export async function myMemberships(): Promise<Membership[]> {
  const { data, error } = await supabase().rpc("my_memberships");
  if (error) throw error;
  return (data ?? []) as Membership[];
}

/** Decides the next page for a signed-in person based on their company memberships. */
export async function routeForMe(): Promise<string> {
  const list = await myMemberships();
  if (list.some((m) => m.status === "active")) return "/dashboard";
  if (list.some((m) => m.status === "pending")) return "/onboarding/waiting";
  return "/onboarding/join";
}

export function emailDomain(email: string) {
  return email.split("@")[1]?.toLowerCase() ?? "";
}

const PUBLIC_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "outlook.com", "hotmail.com", "live.com", "icloud.com",
  "me.com", "proton.me", "protonmail.com", "aol.com", "yandex.com", "zoho.com", "gmx.com", "rediffmail.com",
]);
export function isWorkDomain(domain: string) {
  return Boolean(domain) && !PUBLIC_DOMAINS.has(domain);
}

export function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

/** Turns Supabase error text into plain sentences. */
export function friendlyError(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match. Try again or reset your password.";
  if (m.includes("email not confirmed")) return "Verify your email first. We sent you a code when you signed up.";
  if (m.includes("user already registered")) return "An account with this email already exists. Sign in instead.";
  if (m.includes("provider is not enabled") || m.includes("unsupported provider"))
    return "This sign-in option isn't switched on yet. Use your email and password for now.";
  if (m.includes("rate limit") || m.includes("too many")) return "We couldn’t send the email: the sending limit was reached. Try again later.";
  if (m.includes("token has expired") || m.includes("otp_expired") || m.includes("invalid"))
    return msg.includes("code") || m.includes("token") ? "That code is wrong or has expired. Check the email or send a new code." : msg;
  if (m.includes("password should be")) return "Use at least 8 characters for your password.";
  return msg;
}

/* ---------- role chosen before sign-up (join flow) ---------- */

export type JoinRole = "employee" | "manager" | "finance" | "admin";
const ROLE_KEY = "subnex.role";
const JOIN_ROLE_IDS: JoinRole[] = ["employee", "manager", "finance", "admin"];

export function isJoinRole(v: unknown): v is JoinRole {
  return typeof v === "string" && (JOIN_ROLE_IDS as string[]).includes(v);
}

export function saveChosenRole(role: JoinRole) {
  try {
    localStorage.setItem(ROLE_KEY, role);
  } catch {}
}

export function chosenRole(): JoinRole | null {
  try {
    const v = localStorage.getItem(ROLE_KEY);
    return isJoinRole(v) ? v : null;
  } catch {
    return null;
  }
}

/** Applies the role picked at the start of the join flow once the person has a membership. */
export async function applyChosenRole(companyId: string) {
  const sb = supabase();
  const { data } = await sb.auth.getUser();
  const fromAccount = data.user?.user_metadata?.requested_role;
  const role = isJoinRole(fromAccount) ? fromAccount : chosenRole();
  if (!role) return;
  await sb.rpc("set_my_role", { p_company: companyId, p_role: role });
  try {
    localStorage.removeItem(ROLE_KEY);
  } catch {}
}

/* ---------- where the person is in onboarding ---------- */

/** Cookie the proxy reads so Back or /signin returns to the current onboarding step, not the dashboard. */
export const STEP_COOKIE = "subnex_step";

export function rememberStep(path: string) {
  document.cookie = `${STEP_COOKIE}=${encodeURIComponent(path)}; path=/; max-age=86400; samesite=lax`;
}

export function clearStep() {
  if (document.cookie.includes(`${STEP_COOKIE}=`)) document.cookie = `${STEP_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
