import { supabase } from "@/lib/supabase/client";

export type Company = {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  auto_join: boolean;
  join_code: string;
  invite_token: string;
  setup: { role?: string; teamSize?: string; categories?: string[]; goals?: string[]; reminder_days?: number; notifications?: { renewals?: boolean; idle?: boolean; failed?: boolean; requests?: boolean } };
  monthly_budget: number;
  created_at: string;
};

export type Employee = {
  id: string;
  full_name: string;
  email: string | null;
  department: string | null;
  title: string | null;
  status: "active" | "joining" | "leaving" | "left";
  start_date: string | null;
  end_date: string | null;
  user_id: string | null;
  created_at: string;
};

export type Subscription = {
  id: string;
  name: string;
  vendor: string | null;
  category: string | null;
  plan: string | null;
  billing_cycle: "monthly" | "yearly";
  cost: number;
  currency: string;
  seats_total: number;
  renewal_date: string | null;
  status: "active" | "cancelled" | "trial";
  auto_renew: boolean;
  department: string | null;
  owner_name: string | null;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
};

export type Assignment = {
  id: string;
  subscription_id: string;
  employee_id: string;
  assigned_at: string;
  last_used_at: string | null;
};

export type Invoice = {
  id: string;
  subscription_id: string | null;
  number: string | null;
  amount: number;
  issued_on: string;
  due_on: string | null;
  paid_on: string | null;
  status: "paid" | "upcoming" | "failed";
  payment_method: string | null;
};

export type Activity = { id: string; kind: string; title: string; detail: string | null; amount: number | null; created_at: string };

export type AccessRequest = {
  id: string;
  employee_id: string | null;
  subscription_id: string | null;
  tool_name: string | null;
  reason: string | null;
  status: "pending" | "approved" | "rejected" | "done";
  decided_at?: string | null;
  created_at: string;
};

export type Member = {
  user_id: string;
  role: "owner" | "admin" | "finance" | "manager" | "employee";
  status: "active" | "pending";
  requested_role: string | null;
  full_name: string | null;
  email: string | null;
  joined_via: string | null;
  created_at: string;
};

export type Invite = { id: string; email: string; full_name: string | null; role: string; token: string; accepted_at: string | null; expires_at: string; created_at: string };

export type PaymentMethod = {
  id: string;
  label: string;
  kind: "card" | "upi" | "bank";
  brand: string | null;
  last4: string | null;
  holder: string | null;
  exp_month: number | null;
  exp_year: number | null;
  is_default: boolean;
  created_at: string;
};

export type Report = {
  id: string;
  name: string;
  template: "spend" | "usage" | "renewals" | "leakage" | "employees" | "invoices";
  format: "csv" | "pdf";
  owner_name: string | null;
  last_run_at: string | null;
  schedule: "daily" | "weekly" | "monthly" | null;
  recipients: string | null;
  enabled: boolean;
  created_at: string;
};

export type CompanyData = {
  company: Company;
  employees: Employee[];
  subscriptions: Subscription[];
  assignments: Assignment[];
  invoices: Invoice[];
  activity: Activity[];
  requests: AccessRequest[];
  members: Member[];
  invites: Invite[];
  methods: PaymentMethod[];
  reports: Report[];
};

export async function loadCompanyData(companyId: string, isAdmin: boolean): Promise<CompanyData> {
  const sb = supabase();
  const by = <T,>(r: { data: T[] | null; error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data ?? [];
  };
  const [c, e, s, a, i, act, req, mem, inv, pm, rep] = await Promise.all([
    sb.from("companies").select("*").eq("id", companyId).single(),
    sb.from("employees").select("*").eq("company_id", companyId).order("full_name"),
    sb.from("subscriptions").select("*").eq("company_id", companyId).order("name"),
    sb.from("assignments").select("id, subscription_id, employee_id, assigned_at, last_used_at").eq("company_id", companyId),
    sb.from("invoices").select("*").eq("company_id", companyId).order("issued_on", { ascending: false }),
    sb.from("activity").select("id, kind, title, detail, amount, created_at").eq("company_id", companyId).order("created_at", { ascending: false }).limit(200),
    sb.from("access_requests").select("*").eq("company_id", companyId).order("created_at", { ascending: false }),
    sb.from("members").select("user_id, role, status, requested_role, full_name, email, joined_via, created_at").eq("company_id", companyId),
    isAdmin
      ? sb.from("invites").select("id, email, full_name, role, token, accepted_at, expires_at, created_at").eq("company_id", companyId).order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    sb.from("payment_methods").select("*").eq("company_id", companyId).order("created_at"),
    sb.from("reports").select("*").eq("company_id", companyId).order("created_at"),
  ]);
  if (c.error) throw new Error(c.error.message);
  const num = <T extends Record<string, unknown>>(rows: T[], keys: (keyof T)[]) =>
    rows.map((r) => {
      const o = { ...r };
      for (const k of keys) (o as Record<string, unknown>)[k as string] = Number(r[k] ?? 0);
      return o;
    });
  return {
    company: { ...(c.data as Company), monthly_budget: Number((c.data as Company).monthly_budget ?? 0) },
    employees: by(e) as Employee[],
    subscriptions: num(by(s) as Subscription[], ["cost", "seats_total"]),
    assignments: by(a) as Assignment[],
    invoices: num(by(i) as Invoice[], ["amount"]),
    activity: (by(act) as Activity[]).map((a) => ({ ...a, amount: a.amount == null ? null : Number(a.amount) })),
    requests: by(req) as AccessRequest[],
    members: by(mem) as Member[],
    invites: by(inv as { data: Invite[] | null; error: null }) as Invite[],
    // Older databases may not have this table yet; the app still works without it.
    methods: pm.error ? [] : ((pm.data ?? []) as PaymentMethod[]),
    reports: rep.error ? [] : ((rep.data ?? []) as Report[]),
  };
}

/* ---------- dates ---------- */

export function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function parseDate(s: string | null | undefined) {
  if (!s) return null;
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function daysUntil(s: string | null | undefined) {
  const d = parseDate(s);
  if (!d) return null;
  return Math.round((d.getTime() - today().getTime()) / 86400000);
}

export function toISODate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fmtDate(s: string | null | undefined, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  const d = parseDate(s);
  return d ? d.toLocaleDateString("en-US", opts) : "—";
}

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

/* ---------- money ---------- */

export function inr(n: number, decimals = 0) {
  return "₹" + Math.round(n).toLocaleString("en-IN", { maximumFractionDigits: decimals });
}

/** ₹6.1L, ₹1.2Cr, ₹42K style for tight spaces. */
export function inrShort(n: number) {
  const a = Math.abs(n);
  if (a >= 1e7) return `₹${trim(n / 1e7)}Cr`;
  if (a >= 1e5) return `₹${trim(n / 1e5)}L`;
  if (a >= 1e3) return `₹${trim(n / 1e3)}K`;
  return `₹${Math.round(n)}`;
}
function trim(x: number) {
  return (Math.round(x * 10) / 10).toString();
}

/* ---------- subscription maths ---------- */

export function monthlyCost(s: Pick<Subscription, "cost" | "billing_cycle">) {
  return s.billing_cycle === "yearly" ? s.cost / 12 : s.cost;
}

export function yearlyCost(s: Pick<Subscription, "cost" | "billing_cycle">) {
  return s.billing_cycle === "yearly" ? s.cost : s.cost * 12;
}

export type SubState = "active" | "expiring" | "expired" | "cancelled";

/** Expiring = renews in the next 30 days. Expired = renewal date has passed. */
export function subState(s: Subscription): SubState {
  if (s.status === "cancelled") return "cancelled";
  const d = daysUntil(s.renewal_date);
  if (d === null) return "active";
  if (d < 0) return "expired";
  if (d <= 30) return "expiring";
  return "active";
}

export const IDLE_DAYS = 30;

export function seatsUsed(subId: string, assignments: Assignment[]) {
  return assignments.filter((a) => a.subscription_id === subId).length;
}

/** Assigned seats nobody has used in IDLE_DAYS days. */
export function idleAssignments(subId: string, assignments: Assignment[]) {
  const cutoff = Date.now() - IDLE_DAYS * 86400000;
  return assignments.filter((a) => a.subscription_id === subId && (!a.last_used_at || new Date(a.last_used_at).getTime() < cutoff));
}

export function seatPrice(s: Subscription) {
  return monthlyCost(s) / Math.max(1, s.seats_total);
}

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function lastMonths(n: number) {
  const out: { key: string; label: string; date: Date }[] = [];
  const t = today();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(t.getFullYear(), t.getMonth() - i, 1);
    out.push({ key: monthKey(d), label: d.toLocaleDateString("en-US", { month: "short" }), date: d });
  }
  return out;
}

/**
 * Spend per month. Monthly subscriptions use their invoices when there are any;
 * yearly ones are spread evenly (cost / 12) so a yearly bill doesn't spike one month.
 */
export function spendByMonth(data: Pick<CompanyData, "invoices" | "subscriptions">, n = 6) {
  const months = lastMonths(n);
  const invoicedSubs = new Set(data.invoices.map((i) => i.subscription_id));
  return months.map((m) => {
    const end = new Date(m.date.getFullYear(), m.date.getMonth() + 1, 0);
    let value = 0;
    for (const s of data.subscriptions) {
      if (s.status === "cancelled" || new Date(s.created_at) > end) continue;
      if (s.billing_cycle === "monthly" && invoicedSubs.has(s.id)) {
        value += data.invoices
          .filter((i) => i.subscription_id === s.id && i.issued_on.startsWith(m.key) && i.status !== "failed")
          .reduce((a, i) => a + i.amount, 0);
      } else value += monthlyCost(s);
    }
    return { ...m, value };
  });
}

export function pctChange(now: number, before: number) {
  if (!before) return null;
  return Math.round(((now - before) / before) * 100);
}

/* ---------- CSV ---------- */

export function toCSV(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
}

export function downloadFile(name: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Small CSV parser that handles quoted fields. */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

/**
 * Real six-month series for the dashboard KPI sparklines. Each point is the value as of the end of
 * that month; the last point is today, so it matches the number shown on the card.
 */
export function kpiSeries(data: Pick<CompanyData, "subscriptions" | "employees" | "assignments">, n = 6) {
  const t = today();
  const dates = lastMonths(n).map((m, i, all) =>
    i === all.length - 1 ? t : new Date(m.date.getFullYear(), m.date.getMonth() + 1, 0, 23, 59, 59),
  );
  const live = data.subscriptions.filter((s) => s.status !== "cancelled");
  const at = (iso: string | null) => (iso ? new Date(iso).getTime() : NaN);
  const day = 86400000;
  return {
    subscriptions: dates.map((d) => live.filter((s) => at(s.created_at) <= d.getTime()).length),
    employees: dates.map((d) =>
      data.employees.filter(
        (e) => at(e.created_at) <= d.getTime() && (e.status !== "left" || (d !== t && at(e.end_date) > d.getTime())),
      ).length,
    ),
    expiring: dates.map((d) => {
      const from = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      return live.filter((s) => {
        const r = at(s.renewal_date);
        return at(s.created_at) <= d.getTime() && r >= from && r <= from + 30 * day;
      }).length;
    }),
    utilization: dates.map((d) => {
      const seats = live.filter((s) => at(s.created_at) <= d.getTime()).reduce((a, s) => a + s.seats_total, 0);
      const used = data.assignments.filter((a) => at(a.assigned_at) <= d.getTime()).length;
      return seats ? Math.round((used / seats) * 100) : 0;
    }),
  };
}
