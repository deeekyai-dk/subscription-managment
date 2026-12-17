import type { CompanyData, Subscription } from "@/lib/data";
import { daysUntil, seatPrice, seatsUsed, yearlyCost } from "@/lib/data";
import { findOverlaps } from "@/lib/insights";
import { isIdle, liveSub } from "@/lib/people";

export type LeakType = "unused" | "duplicate" | "ex-employee" | "oversized" | "auto-renew";

export type Leak = {
  id: string;
  type: LeakType;
  sub: Subscription;
  detail: string;
  /** Saving per year if fixed. */
  yearly: number;
  action: string;
  /** Seats to remove (assignment ids) for unused / ex-employee. */
  assignmentIds?: string[];
  /** Seat count to drop by. */
  dropSeats?: number;
  groupId?: string;
  /** Yearly spend by team, for "Leakage by team". */
  byTeam: Record<string, number>;
  /** Can be done in Subnex today, without waiting on a vendor. */
  quick: boolean;
};

export const LEAK_META: Record<LeakType, { label: string; title: string; tone: "red" | "orange" | "violet" | "teal" | "gray"; color: string }> = {
  unused: { label: "Unused", title: "Unused licenses", tone: "red", color: "#FF4F79" },
  duplicate: { label: "Duplicate", title: "Duplicate tools", tone: "orange", color: "#F5902A" },
  "ex-employee": { label: "Leaver", title: "Leaver seats", tone: "red", color: "#EC6A9D" },
  oversized: { label: "Oversized", title: "Oversized plans", tone: "violet", color: "#7156D9" },
  "auto-renew": { label: "Auto-renew", title: "Risky auto-renewals", tone: "teal", color: "#00DCC5" },
};

/** Every way money leaks today, biggest first. Auto-renew risks repeat other leaks, so they're not in the total. */
export function findLeaks(data: Pick<CompanyData, "subscriptions" | "assignments" | "employees">) {
  const subs = data.subscriptions.filter(liveSub);
  const emp = new Map(data.employees.map((e) => [e.id, e]));
  const leaks: Leak[] = [];
  const team = (byTeam: Record<string, number>, t: string | null | undefined, v: number) => {
    const k = t || "Company-wide";
    byTeam[k] = (byTeam[k] ?? 0) + v;
  };

  const dupSubs = new Set<string>();
  for (const o of findOverlaps(subs)) {
    const isSuite = (s: Subscription) => ["Microsoft", "Google"].some((v) => s.name.startsWith(v));
    const keep = o.subs.find(isSuite) ?? o.subs[0];
    for (const s of o.subs.filter((x) => x !== keep && !isSuite(x))) {
      if (dupSubs.has(s.id)) continue;
      dupSubs.add(s.id);
      const byTeam = {};
      team(byTeam, s.department, yearlyCost(s));
      leaks.push({
        id: `dup-${s.id}`,
        type: "duplicate",
        sub: s,
        detail: `Same job as ${keep.name.split(" ")[0]} (${o.title.toLowerCase()})`,
        yearly: yearlyCost(s),
        action: "Cancel plan",
        groupId: o.id,
        byTeam,
        quick: false,
      });
    }
  }

  for (const s of subs) {
    if (dupSubs.has(s.id)) continue;
    const price = seatPrice(s) * 12;
    const seats = data.assignments.filter((a) => a.subscription_id === s.id);
    const leaver = seats.filter((a) => ["leaving", "left"].includes(emp.get(a.employee_id)?.status ?? ""));
    const idle = seats.filter((a) => !leaver.includes(a) && isIdle(a.last_used_at));
    const free = Math.max(0, s.seats_total - seatsUsed(s.id, data.assignments));
    if (leaver.length) {
      const byTeam = {};
      for (const a of leaver) team(byTeam, emp.get(a.employee_id)?.department, price);
      leaks.push({ id: `ex-${s.id}`, type: "ex-employee", sub: s, detail: `${leaver.length} ${leaver.length === 1 ? "seat" : "seats"} of people leaving`, yearly: leaver.length * price, action: "Remove seats", assignmentIds: leaver.map((a) => a.id), dropSeats: leaver.length, byTeam, quick: true });
    }
    if (idle.length) {
      const byTeam = {};
      for (const a of idle) team(byTeam, emp.get(a.employee_id)?.department, price);
      leaks.push({ id: `idle-${s.id}`, type: "unused", sub: s, detail: `${idle.length} ${idle.length === 1 ? "seat" : "seats"} unused for 30+ days`, yearly: idle.length * price, action: "Reclaim seats", assignmentIds: idle.map((a) => a.id), dropSeats: idle.length, byTeam, quick: true });
    }
    if (free > 0 && s.seats_total > 1) {
      const byTeam = {};
      team(byTeam, s.department, free * price);
      leaks.push({ id: `free-${s.id}`, type: "oversized", sub: s, detail: `${free} paid ${free === 1 ? "seat" : "seats"} never handed out`, yearly: free * price, action: "Downgrade", dropSeats: free, byTeam, quick: true });
    }
  }

  const total = leaks.reduce((a, l) => a + l.yearly, 0);

  // Auto-renewals in the next 30 days that would lock in the leaks above.
  for (const s of subs) {
    const d = daysUntil(s.renewal_date);
    if (!s.auto_renew || d == null || d < 0 || d > 30) continue;
    const own = leaks.filter((l) => l.sub.id === s.id);
    const at = own.reduce((a, l) => a + l.yearly, 0);
    if (!at) continue;
    leaks.push({ id: `ar-${s.id}`, type: "auto-renew", sub: s, detail: `Auto-renews in ${d} ${d === 1 ? "day" : "days"} with ${own.length === 1 ? LEAK_META[own[0].type].label.toLowerCase() + " seats" : `${own.length} open leaks`}`, yearly: at, action: "Stop renewal", byTeam: {}, quick: true });
  }

  // Real leaks first; auto-renew warnings repeat them, so they go last.
  leaks.sort((a, b) => Number(a.type === "auto-renew") - Number(b.type === "auto-renew") || b.yearly - a.yearly);
  return { leaks, total };
}
