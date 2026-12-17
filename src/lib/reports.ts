import type { CompanyData, Report } from "@/lib/data";
import { daysUntil, downloadFile, fmtDate, idleAssignments, inr, monthlyCost, seatsUsed, spendByMonth, toCSV, toISODate, today, yearlyCost } from "@/lib/data";
import { findLeaks, LEAK_META } from "@/lib/leaks";
import { liveSub, seatsOf, isCurrent } from "@/lib/people";

export type Template = Report["template"];

export const TEMPLATES: Record<Template, { name: string; text: string }> = {
  spend: { name: "Monthly spend", text: "Where every rupee went this month" },
  usage: { name: "License usage", text: "Seats used vs. paid, per app" },
  renewals: { name: "Renewal forecast", text: "What renews in the next 90 days" },
  leakage: { name: "Money leakage", text: "Overlaps, idle seats and leavers" },
  employees: { name: "People & apps", text: "Who has what, and what it costs" },
  invoices: { name: "Invoices", text: "Every bill this financial year" },
};

type Rows = Record<string, string | number | null>[];

export function buildReport(t: Template, data: CompanyData): Rows {
  const live = data.subscriptions.filter(liveSub);
  if (t === "spend")
    return [...live]
      .sort((a, b) => monthlyCost(b) - monthlyCost(a))
      .map((s) => ({ app: s.name, team: s.department, category: s.category, billing: s.billing_cycle, monthly: Math.round(monthlyCost(s)), yearly: Math.round(yearlyCost(s)), seats: s.seats_total, payment: s.payment_method }));
  if (t === "usage")
    return live.map((s) => {
      const used = seatsUsed(s.id, data.assignments);
      const idle = idleAssignments(s.id, data.assignments).length;
      return { app: s.name, paid_seats: s.seats_total, used, idle_30d: idle, never_assigned: Math.max(0, s.seats_total - used), in_use_pct: Math.round(((used - idle) / Math.max(1, s.seats_total)) * 100) };
    });
  if (t === "renewals")
    return live
      .filter((s) => (daysUntil(s.renewal_date) ?? -1) >= 0 && (daysUntil(s.renewal_date) ?? 999) <= 90)
      .sort((a, b) => (a.renewal_date ?? "").localeCompare(b.renewal_date ?? ""))
      .map((s) => ({ app: s.name, renews: s.renewal_date, in_days: daysUntil(s.renewal_date), amount: s.cost, billing: s.billing_cycle, auto_renew: s.auto_renew ? "yes" : "no", owner: s.owner_name }));
  if (t === "leakage")
    return findLeaks(data).leaks.map((l) => ({ app: l.sub.name, type: LEAK_META[l.type].label, issue: l.detail, saving_per_year: Math.round(l.yearly), fix: l.action }));
  if (t === "employees")
    return data.employees.filter(isCurrent).map((e) => {
      const s = seatsOf(e.id, data);
      return { name: e.full_name, email: e.email, team: e.department, status: e.status, apps: s.map((x) => x.sub.name).join("; "), monthly_cost: Math.round(s.reduce((a, x) => a + x.monthly, 0)) };
    });
  const t0 = today();
  const fy = toISODate(new Date(t0.getMonth() >= 3 ? t0.getFullYear() : t0.getFullYear() - 1, 3, 1));
  const name = (id: string | null) => data.subscriptions.find((s) => s.id === id)?.name ?? "Other";
  return data.invoices.filter((i) => i.issued_on >= fy).map((i) => ({ invoice: i.number, app: name(i.subscription_id), issued: i.issued_on, due: i.due_on, paid: i.paid_on, amount: i.amount, status: i.status === "upcoming" ? "due" : i.status }));
}

export function runReport(name: string, t: Template, format: "csv" | "pdf", data: CompanyData) {
  const rows = buildReport(t, data);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (format === "csv") return downloadFile(`${slug}-${toISODate(today())}.csv`, toCSV(rows));
  const w = window.open("", "_blank", "width=960,height=900");
  if (!w) return;
  const esc = (v: unknown) => String(v ?? "—").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const cols = rows[0] ? Object.keys(rows[0]) : [];
  const money = /monthly|yearly|amount|saving|cost/;
  const cell = (k: string, v: unknown) => (typeof v === "number" && money.test(k) ? inr(v) : esc(v));
  const months = t === "spend" ? spendByMonth(data, 6) : [];
  w.document.write(`<!doctype html><html><head><title>${esc(name)}</title>
<style>body{font-family:system-ui,sans-serif;color:#1E1A2E;padding:40px}h1{font-size:22px;margin:0}p{color:#6B6585;margin:4px 0 20px}
table{width:100%;border-collapse:collapse;font-size:12px}th{text-align:left;color:#6B6585;text-transform:uppercase;font-size:10px;letter-spacing:.06em;border-bottom:1px solid #ddd;padding:6px}
td{padding:7px 6px;border-bottom:1px solid #f0eef7}.m{display:flex;gap:16px;margin-bottom:20px}.m span{background:#F3F0FC;border-radius:10px;padding:8px 12px;font-size:12px}</style></head><body>
<h1>${esc(name)}</h1><p>${esc(data.company.name)} · ${esc(TEMPLATES[t].name)} · ${esc(fmtDate(toISODate(today())))}</p>
${months.length ? `<div class="m">${months.map((m) => `<span>${esc(m.label)}: <b>${esc(inr(m.value))}</b></span>`).join("")}</div>` : ""}
<table><thead><tr>${cols.map((c) => `<th>${esc(c.replace(/_/g, " "))}</th>`).join("")}</tr></thead><tbody>
${rows.map((r) => `<tr>${cols.map((c) => `<td>${cell(c, r[c])}</td>`).join("")}</tr>`).join("")}</tbody></table>
${rows.length ? "" : "<p>No data yet.</p>"}<script>setTimeout(()=>print(),300)</script></body></html>`);
  w.document.close();
}
