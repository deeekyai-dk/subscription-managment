/** Mock sign-up session, kept in the browser so each step can show what the person entered. */
export type AuthSession = {
  name: string;
  email: string;
  company: string;
  domain: string;
  industry: string;
  autoJoin: boolean;
  /** Role picked on the employee path ("employee", "lead", "finance", "admin"). */
  memberRole?: string;
  signedIn: boolean;
};

export const DEFAULT_SESSION: AuthSession = {
  name: "Priya Nair",
  email: "priya@acme.com",
  company: "Acme Inc",
  domain: "acme.com",
  industry: "Software & tech",
  autoJoin: true,
  signedIn: false,
};

const KEY = "subnex.session";

export function loadSession(): AuthSession {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SESSION, ...JSON.parse(raw) } : DEFAULT_SESSION;
  } catch {
    return DEFAULT_SESSION;
  }
}

export function saveSession(patch: Partial<AuthSession>): AuthSession {
  const next = { ...loadSession(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: the flow still works, it just forgets between pages */
  }
  return next;
}

export function signOut() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function domainOf(email: string) {
  return email.split("@")[1]?.toLowerCase() ?? "";
}

export function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

/** 0–4: length, mixed case, digit, symbol. */
export function passwordScore(pw: string) {
  if (pw.length < 8) return pw.length ? 1 : 0;
  let s = 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

/** The demo company that every join path finds. */
export const DEMO_COMPANY = { name: "Acme Inc", domain: "acme.com", members: 248, code: "ACME4821" };
