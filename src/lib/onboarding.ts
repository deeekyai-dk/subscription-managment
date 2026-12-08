export type RoleId = "admin" | "finance" | "ops" | "founder" | "employee";
export type TeamSizeId = "1" | "2-10" | "11-50" | "51-200" | "201-1k" | "1k+";
export type CategoryId =
  | "design"
  | "productivity"
  | "communication"
  | "developer"
  | "marketing"
  | "hr"
  | "security"
  | "other";
export type GoalId = "unused" | "renewals" | "licenses" | "team-spend" | "reports" | "failed-payments";

export type OnboardingAnswers = {
  role: RoleId;
  teamSize: TeamSizeId;
  categories: CategoryId[];
  goals: GoalId[];
};

export const DEFAULT_ANSWERS: OnboardingAnswers = {
  role: "admin",
  teamSize: "11-50",
  categories: ["design", "productivity", "communication"],
  goals: ["unused", "renewals"],
};

export const ROLES: { id: RoleId; title: string; text: string; icon: "Shield" | "Cash" | "Briefcase" | "Flag" | "Users" }[] = [
  { id: "admin", title: "IT / Admin", text: "Manage tools, licenses and employee access", icon: "Shield" },
  { id: "finance", title: "Finance / Accounts", text: "Track spend, invoices and payments", icon: "Cash" },
  { id: "ops", title: "Operations / Procurement", text: "Handle vendors, contracts and renewals", icon: "Briefcase" },
  { id: "founder", title: "Founder / Owner", text: "Keep an eye on the whole company", icon: "Flag" },
  { id: "employee", title: "Employee", text: "View your tools and request access", icon: "Users" },
];

export const TEAM_SIZES: { id: TeamSizeId; badge: string; title: string; text: string; seats: number }[] = [
  { id: "1", badge: "1", title: "Just me", text: "Freelancer or solo founder", seats: 1 },
  { id: "2-10", badge: "2–10", title: "Small team", text: "2 to 10 people", seats: 10 },
  { id: "11-50", badge: "11–50", title: "Growing team", text: "11 to 50 people", seats: 20 },
  { id: "51-200", badge: "51–200", title: "Mid-size company", text: "51 to 200 people", seats: 20 },
  { id: "201-1k", badge: "201–1k", title: "Large company", text: "201 to 1,000 people", seats: 20 },
  { id: "1k+", badge: "1k+", title: "Enterprise", text: "More than 1,000 people", seats: 20 },
];

export const CATEGORIES: { id: CategoryId; title: string; text: string; icon: "Pen" | "Clipboard" | "Chat" | "Cloud" | "Chart" | "Users" | "Shield" | "Dots" }[] = [
  { id: "design", title: "Design & creative", text: "Design, video and creative tools", icon: "Pen" },
  { id: "productivity", title: "Productivity & office", text: "Docs, email and office suites", icon: "Clipboard" },
  { id: "communication", title: "Communication", text: "Chat, meetings and calls", icon: "Chat" },
  { id: "developer", title: "Developer & cloud", text: "Hosting, code and cloud services", icon: "Cloud" },
  { id: "marketing", title: "Marketing & analytics", text: "Ads, SEO and reporting tools", icon: "Chart" },
  { id: "hr", title: "HR & finance", text: "Payroll, hiring and accounting", icon: "Users" },
  { id: "security", title: "Security & IT", text: "Passwords, VPN and device tools", icon: "Shield" },
  { id: "other", title: "Other / not sure", text: "We'll help you find them later", icon: "Dots" },
];

export const GOALS: { id: GoalId; title: string; text: string; icon: "Cash" | "Bell" | "UserPlus" | "Pie" | "File" | "Alert" }[] = [
  { id: "unused", title: "Cut unused subscriptions", text: "Find waste and save money", icon: "Cash" },
  { id: "renewals", title: "Never miss a renewal", text: "Get reminders before due dates", icon: "Bell" },
  { id: "licenses", title: "Assign licenses easily", text: "Give and remove access fast", icon: "UserPlus" },
  { id: "team-spend", title: "Track spend by team", text: "See cost per department", icon: "Pie" },
  { id: "reports", title: "Create finance reports", text: "Export clean monthly reports", icon: "File" },
  { id: "failed-payments", title: "Catch failed payments", text: "Get alerted right away", icon: "Alert" },
];

export const MAX_GOALS = 3;
export const STORAGE_KEY = "subnex.onboarding";

export function saveAnswers(a: OnboardingAnswers) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
  } catch {
    /* storage unavailable: ignore */
  }
}

export function loadAnswers(): OnboardingAnswers | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_ANSWERS, ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}
