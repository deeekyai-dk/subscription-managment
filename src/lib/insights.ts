import type { CompanyData, Subscription } from "@/lib/data";
import { idleAssignments, monthlyCost, seatPrice, seatsUsed, subState } from "@/lib/data";
import { vendorKey } from "@/components/app/VendorMark";

/** Tools that do the same job. A company paying for two or more in a group is paying twice. */
export const OVERLAP_GROUPS: { id: string; title: string; match: string[] }[] = [
  { id: "meetings", title: "Video meetings", match: ["zoom", "google meet", "microsoft teams", "webex", "gotomeeting"] },
  { id: "docs", title: "Docs and wikis", match: ["notion", "confluence", "coda", "google docs", "workspace", "quip"] },
  { id: "pm", title: "Project tracking", match: ["jira", "asana", "trello", "linear", "monday", "clickup", "basecamp"] },
  { id: "chat", title: "Team chat", match: ["slack", "microsoft teams", "discord", "chanty", "google chat"] },
  { id: "storage", title: "File storage", match: ["dropbox", "box", "onedrive", "google drive", "workspace"] },
  { id: "design", title: "Design tools", match: ["figma", "sketch", "canva", "adobe xd"] },
  { id: "video", title: "Screen recording", match: ["loom", "vidyard", "screencast"] },
  { id: "whiteboard", title: "Whiteboards", match: ["miro", "mural", "figjam", "whimsical"] },
];

function matches(s: Subscription, words: string[]) {
  // Whole words only, so a plan name like "Canva Teams" or "Dropbox" doesn't match "teams" or "box".
  const hay = ` ${s.name} ${s.vendor ?? ""} `.toLowerCase().replace(/[^a-z0-9]+/g, " ");
  return words.some((w) => hay.includes(` ${w} `));
}

export type Overlap = { id: string; title: string; subs: Subscription[]; saving: number };

/** Overlap groups with 2+ live tools. Saving = cost of all but the most expensive one. */
export function findOverlaps(subs: Subscription[]): Overlap[] {
  const live = subs.filter((s) => s.status !== "cancelled" && subState(s) !== "expired");
  const out: Overlap[] = [];
  for (const g of OVERLAP_GROUPS) {
    const inGroup = live.filter((s) => matches(s, g.match));
    // Microsoft 365 includes Teams and OneDrive; count it in meetings, chat and storage.
    const withSuite = [...inGroup];
    if (["meetings", "chat", "storage"].includes(g.id)) {
      for (const s of live) if (vendorKey(s.vendor, s.name) === "microsoft" && !withSuite.includes(s)) withSuite.push(s);
    }
    const uniq = [...new Set(withSuite)];
    if (uniq.length < 2) continue;
    const sorted = [...uniq].sort((a, b) => monthlyCost(b) - monthlyCost(a));
    // Suites (Microsoft 365, Google Workspace) stay; the cheaper single-purpose tools go.
    const isSuite = (s: Subscription) => ["microsoft", "google"].includes(vendorKey(s.vendor, s.name) ?? "");
    const keep = sorted.find(isSuite) ?? sorted[0];
    const saving = sorted.filter((s) => s !== keep && !isSuite(s)).reduce((a, s) => a + monthlyCost(s), 0);
    if (saving > 0) out.push({ id: g.id, title: g.title, subs: sorted, saving });
  }
  return out.sort((a, b) => b.saving - a.saving);
}

export type IdleSeat = { sub: Subscription; idle: number; unassigned: number; seats: number; monthly: number };

/** Paid seats nobody uses: assigned but no use in 30 days, or never assigned. */
export function findIdleSeats(data: Pick<CompanyData, "subscriptions" | "assignments">): IdleSeat[] {
  return data.subscriptions
    .filter((s) => s.status !== "cancelled" && subState(s) !== "expired" && s.seats_total > 1)
    .map((s) => {
      const used = seatsUsed(s.id, data.assignments);
      const idle = idleAssignments(s.id, data.assignments).length;
      const unassigned = Math.max(0, s.seats_total - used);
      const seats = idle + unassigned;
      return { sub: s, idle, unassigned, seats, monthly: seats * seatPrice(s) };
    })
    .filter((x) => x.seats > 0 && x.monthly > 0)
    .sort((a, b) => b.monthly - a.monthly);
}

/** Subscriptions with no logins at all (every seat idle) — candidates to cancel. */
export function findUnusedApps(data: Pick<CompanyData, "subscriptions" | "assignments">) {
  return data.subscriptions.filter((s) => {
    if (s.status === "cancelled" || subState(s) === "expired") return false;
    const used = seatsUsed(s.id, data.assignments);
    return used > 0 && idleAssignments(s.id, data.assignments).length === used;
  });
}

export function leakage(data: Pick<CompanyData, "subscriptions" | "assignments">) {
  const overlaps = findOverlaps(data.subscriptions);
  const unused = findUnusedApps(data);
  const unusedIds = new Set(unused.map((s) => s.id));
  const idle = findIdleSeats(data).filter((x) => !unusedIds.has(x.sub.id));
  const overlapTotal = overlaps.reduce((a, o) => a + o.saving, 0);
  const idleTotal = idle.reduce((a, x) => a + x.monthly, 0);
  const unusedTotal = unused.reduce((a, s) => a + monthlyCost(s), 0);
  return { overlaps, idle, unused, overlapTotal, idleTotal, unusedTotal, total: overlapTotal + idleTotal + unusedTotal };
}
