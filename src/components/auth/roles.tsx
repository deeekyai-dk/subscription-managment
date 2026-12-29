import { Icon } from "@/components/icons";
import type { JoinRole } from "@/lib/flow";

export const JOIN_ROLES: { id: JoinRole; icon: React.ReactNode; title: string; text: string; badge?: string }[] = [
  { id: "employee", icon: <Icon.Users size={20} />, title: "Employee", text: "See your tools and request access" },
  { id: "manager", icon: <Icon.Briefcase size={20} />, title: "Team lead / Manager", text: "Approve requests and see your team’s tools", badge: "Needs admin approval" },
  { id: "finance", icon: <Icon.Cash size={20} />, title: "Finance / Accounts", text: "Track spend, invoices and payments", badge: "Needs admin approval" },
  { id: "admin", icon: <Icon.Shield size={20} />, title: "IT / Admin", text: "Manage tools, licences and people", badge: "Needs admin approval" },
];
