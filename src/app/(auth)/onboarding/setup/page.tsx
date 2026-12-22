"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { ADMIN_PANEL, ADMIN_STEPS, AuthShell, ChoiceRow, GlassCard, Notice, Panel, StepList, TextLink } from "@/components/auth/ui";
import { supabase } from "@/lib/supabase/client";
import { CATEGORIES, DEFAULT_ANSWERS, GOALS, MAX_GOALS, ROLES, TEAM_SIZES, type OnboardingAnswers } from "@/lib/onboarding";
import { friendlyError, rememberStep } from "@/lib/flow";
import { useMe } from "@/lib/useMe";

const QUESTIONS = [
  { title: "What’s your role?", sub: "We’ll show you the things that matter to your job first." },
  { title: "How big is your team?", sub: "This helps us size seats and spot unused licences." },
  { title: "Which tools does your team pay for?", sub: "Pick all that apply. You can add more later." },
  { title: "What do you want Subnex to do first?", sub: `Pick up to ${MAX_GOALS}. We’ll set up your dashboard around them.` },
];

export default function SetupPage() {
  const router = useRouter();
  const { memberships } = useMe();
  const company = memberships?.find((m) => m.status === "active" && (m.role === "owner" || m.role === "admin"));
  const [q, setQ] = useState(0);
  const [a, setA] = useState<OnboardingAnswers>({ ...DEFAULT_ANSWERS, categories: [], goals: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => rememberStep("/onboarding/setup"), []);

  useEffect(() => {
    if (memberships && !company) router.replace("/onboarding/join");
  }, [memberships, company, router]);

  const canNext = q === 2 ? a.categories.length > 0 : q === 3 ? a.goals.length > 0 : true;

  async function next() {
    setError(null);
    if (q < 3) return setQ(q + 1);
    if (!company) return;
    setBusy(true);
    const { error } = await supabase().from("companies").update({ setup: a }).eq("id", company.company_id);
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    router.push("/onboarding/invite");
  }

  function toggle<K extends "categories" | "goals">(key: K, id: OnboardingAnswers[K][number], max?: number) {
    setA((prev) => {
      const list = prev[key] as string[];
      const has = list.includes(id as string);
      if (!has && max && list.length >= max) return prev;
      return { ...prev, [key]: has ? list.filter((x) => x !== id) : [...list, id] };
    });
  }

  return (
    <AuthShell
      eyebrow={`Step 4 of 5 · Question ${q + 1} of 4`}
      progress={{ step: 4, total: 5 }}
      topRight={
        q > 0 ? (
          <button type="button" onClick={() => setQ(q - 1)} className="flex items-center gap-1.5 hover:text-ink">
            <Icon.ArrowLeft size={16} /> Back
          </button>
        ) : (
          <TextLink href="/onboarding/invite">Skip for now</TextLink>
        )
      }
      title={QUESTIONS[q].title}
      subtitle={QUESTIONS[q].sub}
      primary={{ label: q < 3 ? "Continue" : "Finish setup", onClick: next, disabled: !canNext, loading: busy }}
      footerLeft={
        <div className="flex gap-1.5" aria-hidden="true">
          {QUESTIONS.map((_, i) => (
            <span key={i} className={`h-2 rounded-full transition-all ${i === q ? "w-6 bg-violet" : "w-2 bg-violet/30"}`} />
          ))}
        </div>
      }
      panel={
        <Panel {...ADMIN_PANEL} footnote="Your answers only shape your dashboard. Change them any time in Settings.">
          <GlassCard label={company ? `Setting up ${company.company_name}` : "Setting up your workspace"}>
            <ul className="flex flex-col gap-2 text-[13px] text-ink/80">
              <li>Role: <b className="font-semibold text-ink">{ROLES.find((r) => r.id === a.role)?.title}</b></li>
              <li>Team: <b className="font-semibold text-ink">{TEAM_SIZES.find((t) => t.id === a.teamSize)?.title}</b></li>
              <li>Tools: <b className="font-semibold text-ink">{a.categories.length ? `${a.categories.length} categories` : "not picked yet"}</b></li>
              <li>Goals: <b className="font-semibold text-ink">{a.goals.length ? `${a.goals.length} picked` : "not picked yet"}</b></li>
            </ul>
          </GlassCard>
          <StepList steps={ADMIN_STEPS} current={4} />
        </Panel>
      }
    >
      {error && <Notice>{error}</Notice>}
      {q === 0 && (
        <div role="radiogroup" className="flex flex-col gap-3">
          {ROLES.filter((r) => r.id !== "employee").map((r) => {
            const Ico = Icon[r.icon];
            return <ChoiceRow key={r.id} selected={a.role === r.id} onSelect={() => setA({ ...a, role: r.id })} icon={<Ico size={20} />} title={r.title} text={r.text} />;
          })}
        </div>
      )}
      {q === 1 && (
        <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
          {TEAM_SIZES.map((t) => (
            <ChoiceRow
              key={t.id}
              selected={a.teamSize === t.id}
              onSelect={() => setA({ ...a, teamSize: t.id })}
              leading={<span className="flex h-10 min-w-12 items-center justify-center rounded-[12px] bg-violet/12 px-2 text-[13px] font-semibold text-violet">{t.badge}</span>}
              title={t.title}
              text={t.text}
            />
          ))}
        </div>
      )}
      {q === 2 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {CATEGORIES.map((c) => {
            const Ico = Icon[c.icon];
            return (
              <ChoiceRow key={c.id} multi selected={a.categories.includes(c.id)} onSelect={() => toggle("categories", c.id)} icon={<Ico size={20} />} title={c.title} text={c.text} />
            );
          })}
        </div>
      )}
      {q === 3 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {GOALS.map((g) => {
            const Ico = Icon[g.icon];
            const on = a.goals.includes(g.id);
            return (
              <ChoiceRow key={g.id} multi selected={on} onSelect={() => toggle("goals", g.id, MAX_GOALS)} icon={<Ico size={20} />} title={g.title} text={g.text} />
            );
          })}
          <p className="text-[12px] text-ink/55 sm:col-span-2">
            {a.goals.length}/{MAX_GOALS} picked
          </p>
        </div>
      )}
    </AuthShell>
  );
}
