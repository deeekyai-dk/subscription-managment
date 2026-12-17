import type { CompanyData, Employee, Subscription } from "@/lib/data";
import { IDLE_DAYS, daysUntil, seatPrice, seatsUsed, subState } from "@/lib/data";

export const TEAMS = ["Engineering", "Design", "Marketing", "Sales", "Finance", "HR", "Operations", "Support"];

export function liveSub(s: Subscription) {
  return s.status !== "cancelled" && subState(s) !== "expired";
}

export function isIdle(lastUsed: string | null) {
  if (!lastUsed) return true;
  return Date.now() - new Date(lastUsed).getTime() > IDLE_DAYS * 86400000;
}

/** An employee's seats, with the app and its monthly per-seat cost. */
export function seatsOf(empId: string, data: Pick<CompanyData, "assignments" | "subscriptions">) {
  const subs = new Map(data.subscriptions.map((s) => [s.id, s]));
  return data.assignments
    .filter((a) => a.employee_id === empId)
    .map((a) => ({ a, sub: subs.get(a.subscription_id)! }))
    .filter((x) => x.sub)
    .map((x) => ({ ...x, monthly: liveSub(x.sub) ? seatPrice(x.sub) : 0, idle: isIdle(x.a.last_used_at) }))
    .sort((p, q) => q.monthly - p.monthly);
}

export function personCost(empId: string, data: Pick<CompanyData, "assignments" | "subscriptions">) {
  return seatsOf(empId, data).reduce((t, x) => t + x.monthly, 0);
}

export function freeSeats(s: Subscription, data: Pick<CompanyData, "assignments">) {
  return Math.max(0, s.seats_total - seatsUsed(s.id, data.assignments));
}

export function isCurrent(e: Employee) {
  return e.status !== "left";
}

/** Days until an employee's join or leave date (null if none). */
export function moveDays(e: Employee) {
  if (e.status === "joining") return daysUntil(e.start_date);
  if (e.status === "leaving") return daysUntil(e.end_date);
  return null;
}

/** Match a free-text tool name from a request to a subscription. */
export function subForRequest(name: string | null, id: string | null, subs: Subscription[]) {
  if (id) return subs.find((s) => s.id === id) ?? null;
  if (!name) return null;
  const n = name.toLowerCase();
  const first = n.split(" ")[0];
  return subs.find((s) => s.name.toLowerCase() === n) ?? subs.find((s) => s.status !== "cancelled" && s.name.toLowerCase().startsWith(first)) ?? null;
}
