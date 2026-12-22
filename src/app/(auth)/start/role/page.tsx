"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AuthShell, BackLink, ChoiceRow, GlassCard, JOIN_PANEL, JOIN_STEPS, Panel, Pill, StepList } from "@/components/auth/ui";
import { JOIN_ROLES } from "@/components/auth/roles";
import { isJoinRole, saveChosenRole, type JoinRole } from "@/lib/flow";

export default function StartRolePage() {
  const router = useRouter();
  const params = useSearchParams();
  const fromUrl = params.get("role");
  const [role, setRole] = useState<JoinRole>(isJoinRole(fromUrl) ? fromUrl : "employee");

  function next() {
    saveChosenRole(role);
    router.push(`/signup?flow=join&role=${role}`);
  }

  return (
    <AuthShell
      eyebrow="Step 1 of 4"
      progress={{ step: 1, total: 4 }}
      topRight={<BackLink href="/start" />}
      title="What’s your role?"
      subtitle="Are you an admin or part of the team? This sets what you see first."
      primary={{ label: "Continue", onClick: next }}
      panel={
        <Panel {...JOIN_PANEL} footnote="Your admin can change your role later.">
          <GlassCard label="Admin or team member?">
            <p className="text-[14px] leading-6 text-ink/80">
              Employees, managers and finance join straight in. IT admins get full access once a current admin approves.
            </p>
          </GlassCard>
          <StepList steps={JOIN_STEPS} current={1} />
        </Panel>
      }
    >
      <div role="radiogroup" className="flex flex-col gap-3">
        {JOIN_ROLES.map((r) => (
          <ChoiceRow
            key={r.id}
            selected={role === r.id}
            onSelect={() => setRole(r.id)}
            icon={r.icon}
            title={r.title}
            text={r.text}
            badge={r.badge ? <Pill tone="orange">{r.badge}</Pill> : undefined}
          />
        ))}
      </div>
    </AuthShell>
  );
}
