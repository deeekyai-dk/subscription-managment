"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { AuthShell, ChoiceRow, JOIN_STEPS, Notice, Panel, Pill, StepList, TextLink } from "@/components/auth/ui";
import { PanelCompany } from "@/components/auth/CompanyBits";
import { supabase } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/flow";
import { useMe } from "@/lib/useMe";

const ROLES = [
  { id: "employee", icon: <Icon.Users size={20} />, title: "Employee", text: "See your tools and request access" },
  { id: "manager", icon: <Icon.Briefcase size={20} />, title: "Team lead / Manager", text: "Approve requests and see your team’s tools" },
  { id: "finance", icon: <Icon.Cash size={20} />, title: "Finance / Accounts", text: "Track spend, invoices and payments" },
  { id: "admin", icon: <Icon.Shield size={20} />, title: "IT / Admin", text: "Manage tools, licences and people", badge: "Needs admin approval" },
] as const;

export default function RolePage() {
  const router = useRouter();
  const { memberships } = useMe();
  const active = memberships?.filter((m) => m.status === "active").at(-1);
  const [role, setRole] = useState<(typeof ROLES)[number]["id"]>("employee");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (memberships && !active) router.replace("/onboarding/join");
    if (active && (active.role === "finance" || active.role === "manager")) setRole(active.role);
  }, [memberships, active, router]);

  async function done() {
    if (!active) return;
    setBusy(true);
    const { error } = await supabase().rpc("set_my_role", { p_company: active.company_id, p_role: role });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    router.replace("/dashboard");
  }

  const first = active?.company_name.split(" ")[0] ?? "your company";

  return (
    <AuthShell
      eyebrow="Step 4 of 4"
      progress={{ step: 4, total: 4 }}
      topRight={<TextLink href="/dashboard">Skip for now</TextLink>}
      title={`What’s your role at ${first}?`}
      subtitle="This sets what you see first. Your admin can change it later."
      primary={{ label: "Go to my dashboard", onClick: done, loading: busy }}
      panel={
        <Panel title={`You’re in! Welcome to ${first}`} text="Pick your role and we’ll set up your dashboard around it." footnote="You can change this later in Settings.">
          {active && (
            <PanelCompany
              company={{ name: active.company_name, domain: active.domain, member_count: active.member_count }}
              note={
                <>
                  <Icon.Check size={13} className="text-[#8fbf00]" /> You joined today
                </>
              }
            />
          )}
          <StepList steps={JOIN_STEPS} current={4} />
        </Panel>
      }
    >
      {error && <Notice>{error}</Notice>}
      <div role="radiogroup" className="flex flex-col gap-3">
        {ROLES.map((r) => (
          <ChoiceRow
            key={r.id}
            selected={role === r.id}
            onSelect={() => setRole(r.id)}
            icon={r.icon}
            title={r.title}
            text={r.text}
            badge={"badge" in r ? <Pill tone="orange">{r.badge}</Pill> : undefined}
          />
        ))}
      </div>
    </AuthShell>
  );
}
