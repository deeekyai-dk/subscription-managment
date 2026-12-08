import type { Vendor } from "@/components/logos";

export const KPIS = [
  { label: "Total Subscriptions", value: "146", delta: "12%", up: true, icon: "Card" as const },
  { label: "Active Employees", value: "315", delta: "8%", up: true, icon: "Users" as const },
  { label: "Expiring Soon", value: "24", delta: "36%", up: false, icon: "Calendar" as const },
  { label: "Total Spend", value: "₹4,28,321", delta: "6%", up: true, icon: "Rupee" as const },
  { label: "License Utilization", value: "78%", delta: "4%", up: true, icon: "Gauge" as const },
];

export const STATUS = { active: 112, expiring: 24, expired: 10 };

export const SPEND_TREND = [
  { month: "May", value: 1.2 },
  { month: "Jun", value: 2.8 },
  { month: "Jul", value: 2.3 },
  { month: "Aug", value: 4.2 },
  { month: "Sep", value: 6.1 },
  { month: "Oct", value: 5.6 },
];

export const TOP_SPEND: { vendor: Vendor; name: string; amount: string; pct: number }[] = [
  { vendor: "microsoft", name: "Microsoft 365", amount: "₹1,20,000", pct: 28 },
  { vendor: "adobe", name: "Adobe Creative Cloud", amount: "₹95,000", pct: 22 },
  { vendor: "google", name: "Google Workspace", amount: "₹73,000", pct: 17 },
  { vendor: "slack", name: "Slack", amount: "₹36,000", pct: 8 },
  { vendor: "figma", name: "Figma", amount: "₹36,000", pct: 8 },
];

export const RENEWALS: { vendor: Vendor; name: string; company: string; date: string; cost: string; days: number }[] = [
  { vendor: "adobe", name: "Adobe Creative Cloud", company: "Adobe", date: "Nov 5, 2026", cost: "₹95,000", days: 6 },
  { vendor: "microsoft", name: "Microsoft 365 Business", company: "Microsoft", date: "Nov 13, 2026", cost: "₹1,25,000", days: 14 },
  { vendor: "figma", name: "Figma Professional", company: "Figma", date: "Nov 20, 2026", cost: "₹36,000", days: 21 },
  { vendor: "slack", name: "Slack Pro", company: "Slack", date: "Nov 20, 2026", cost: "₹36,000", days: 21 },
];

export const ACTIVITY: { kind: "add" | "done" | "remove" | "fail"; title: string; detail: string; ago: string }[] = [
  { kind: "add", title: "New subscription assigned", detail: "Figma Professional → 3 employees", ago: "1h ago" },
  { kind: "done", title: "Renewal Complete", detail: "Google Workspace (₹73,000)", ago: "3h ago" },
  { kind: "remove", title: "Employee Removed", detail: "Riya · Slack Pro", ago: "7h ago" },
  { kind: "fail", title: "Payment Failed", detail: "Adobe Creative Cloud (₹93,000)", ago: "1d ago" },
  { kind: "add", title: "New employee added", detail: "Amith · Assigned Microsoft 365", ago: "1d ago" },
];

export const QUICK_ACTIONS = ["Assign Subscription", "Renew Subscription", "Add Employee", "Export Report"];
