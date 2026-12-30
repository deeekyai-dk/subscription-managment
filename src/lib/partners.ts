import type { CompanyData, Subscription } from "@/lib/data";
import { matches } from "@/lib/insights";
import { liveSub } from "@/lib/people";

/**
 * Tools Subnex can suggest when a company has nothing for a job.
 *
 * `feeLink` is the tracking link a vendor gives us after approving Subnex for its referral
 * program. Leave it null until that real link exists: the card then uses the vendor's normal
 * site and says that Subnex earns nothing from it. Never put a made-up link here.
 */
export type Partner = {
  id: string;
  name: string;
  /** Words that identify the vendor in a company's subscription list. */
  match: string[];
  site: string;
  feeLink: string | null;
  /** Google's referral terms (section 9) don't allow the link to open a new window. */
  sameTab?: boolean;
};

const PARTNERS = {
  adobe: { id: "adobe", name: "Adobe Creative Cloud", match: ["adobe"], site: "https://www.adobe.com/creativecloud.html", feeLink: null },
  clickup: { id: "clickup", name: "ClickUp", match: ["clickup"], site: "https://clickup.com/", feeLink: null },
  freshdesk: { id: "freshdesk", name: "Freshdesk", match: ["freshdesk", "freshworks"], site: "https://www.freshworks.com/freshdesk/", feeLink: null },
  google: { id: "google", name: "Google Workspace", match: ["google", "gsuite"], site: "https://workspace.google.com/", feeLink: null, sameTab: true },
  hubspot: { id: "hubspot", name: "HubSpot CRM", match: ["hubspot"], site: "https://www.hubspot.com/products/crm", feeLink: null },
  miro: { id: "miro", name: "Miro", match: ["miro"], site: "https://miro.com/", feeLink: null },
  monday: { id: "monday", name: "monday.com", match: ["monday"], site: "https://monday.com/", feeLink: null },
  zohocrm: { id: "zohocrm", name: "Zoho CRM", match: ["zoho"], site: "https://www.zoho.com/crm/", feeLink: null },
} satisfies Record<string, Partner>;

type Job = {
  id: string;
  title: string;
  /** Any of these in the list means the job is already covered. */
  covered: string[];
  /** Teams that need this job done. Leave out when every company needs it. */
  teams?: string[];
  /** Alphabetical, so a fee can never move a tool up. */
  partners: Partner[];
};

const SUITES = ["microsoft", "office 365", "google workspace", "gsuite", "zoho workplace", "zoho one"];

const JOBS: Job[] = [
  // An office suite includes video calls, so a separate meetings tool is never suggested.
  { id: "office", title: "Email and office apps", covered: SUITES, partners: [PARTNERS.google] },
  {
    id: "pm",
    title: "Project tracking",
    covered: ["jira", "atlassian", "asana", "trello", "linear", "monday", "clickup", "basecamp", "notion", "zoho projects", "zoho one", "wrike", "smartsheet"],
    teams: ["Engineering", "Marketing", "Operations"],
    partners: [PARTNERS.clickup, PARTNERS.monday],
  },
  {
    id: "crm",
    title: "Customer records (CRM)",
    covered: ["hubspot", "salesforce", "pipedrive", "zoho crm", "zoho one", "freshsales", "dynamics", "close", "copper"],
    teams: ["Sales"],
    partners: [PARTNERS.hubspot, PARTNERS.zohocrm],
  },
  {
    id: "helpdesk",
    title: "Customer support desk",
    covered: ["zendesk", "freshdesk", "freshworks", "intercom", "help scout", "zoho desk", "zoho one", "gorgias", "front"],
    teams: ["Support"],
    partners: [PARTNERS.freshdesk],
  },
  { id: "design", title: "Design tools", covered: ["adobe", "figma", "canva", "sketch", "affinity"], teams: ["Design"], partners: [PARTNERS.adobe] },
  { id: "whiteboard", title: "Online whiteboard", covered: ["miro", "mural", "figjam", "figma", "whimsical", "lucidspark"], teams: ["Design"], partners: [PARTNERS.miro] },
];

/** Too few tools listed means the list isn't finished, not that the company has gaps. */
const MIN_TOOLS = 3;

export type Suggestion = { id: string; title: string; reason: string; partners: Partner[]; asked: number };

/**
 * Jobs this company has no live tool for, with tools that do them. Only real gaps count: Subnex
 * exists to cut spend, so it never suggests a second tool for a covered job, or a vendor the
 * company already has or has cancelled. Fees play no part in what is returned or in which order.
 */
export function suggestTools(data: Pick<CompanyData, "subscriptions" | "employees" | "requests">): Suggestion[] {
  const live = data.subscriptions.filter(liveSub);
  if (live.length < MIN_TOOLS) return [];
  const people = data.employees.filter((e) => e.status !== "left");
  const pending = data.requests.filter((r) => r.status === "pending" && r.tool_name);

  const out: Suggestion[] = [];
  for (const job of JOBS) {
    if (live.some((s) => matches(s, job.covered))) continue;
    const partners = job.partners.filter((p) => !data.subscriptions.some((s: Subscription) => matches(s, p.match)));
    if (!partners.length) continue;
    const words = [...job.covered, ...partners.flatMap((p) => p.match)];
    const asked = pending.filter((r) => matches({ name: r.tool_name!, vendor: null }, words)).length;
    const team = job.teams?.map((t) => ({ t, n: people.filter((e) => e.department === t).length })).find((x) => x.n > 0);
    if (job.teams && !team && !asked) continue;
    const reason = asked
      ? `${asked} open ${asked === 1 ? "request" : "requests"} and no tool for it`
      : team
        ? `${team.t} has ${team.n} ${team.n === 1 ? "person" : "people"} and no tool for it`
        : "No tool in your list does this";
    out.push({ id: job.id, title: job.title, reason, partners, asked });
  }
  // What people asked for comes first; otherwise the order of JOBS stays.
  return out.sort((a, b) => b.asked - a.asked);
}
