"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { LetterTile } from "@/components/brand";
import { ADMIN_PANEL, ADMIN_STEPS, AuthShell, BackLink, Field, GlassCard, IconTile, Notice, Panel, Pill, StepList } from "@/components/auth/ui";
import { supabase } from "@/lib/supabase/client";
import { emailDomain, friendlyError, isWorkDomain, rememberStep } from "@/lib/flow";
import { useMe } from "@/lib/useMe";

const INDUSTRIES = ["Software & tech", "Finance", "Healthcare", "Retail", "Manufacturing", "Education", "Other"];

export default function CompanyDetailsPage() {
  const router = useRouter();
  const { me, memberships } = useMe();
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [autoJoin, setAutoJoin] = useState(true);
  const [industry, setIndustry] = useState("Software & tech");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const myDomain = me ? emailDomain(me.email) : "";
  const work = isWorkDomain(myDomain);

  useEffect(() => rememberStep("/onboarding/company"), []);

  useEffect(() => {
    if (me && !domain && work) setDomain(myDomain);
  }, [me, domain, work, myDomain]);

  // Already owns a company (came back with the browser button): continue setup.
  useEffect(() => {
    const owned = memberships?.find((m) => m.role === "owner");
    if (owned) router.replace("/onboarding/setup");
  }, [memberships, router]);

  const cleanDomain = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  const verified = Boolean(cleanDomain) && cleanDomain === myDomain;

  async function submit() {
    setTouched(true);
    setError(null);
    if (name.trim().length < 2) return;
    setBusy(true);
    const { error } = await supabase().rpc("create_company", {
      p_name: name.trim(),
      p_domain: verified ? cleanDomain : null,
      p_industry: industry,
      p_auto_join: verified && autoJoin,
    });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    router.replace("/onboarding/setup");
  }

  return (
    <AuthShell
      onSubmit={submit}
      eyebrow="Step 3 of 5"
      progress={{ step: 3, total: 5 }}
      topRight={<BackLink href="/start" />}
      title="Tell us about your company"
      subtitle="This creates your workspace. Teammates see this name when they join."
      primary={{ label: "Continue", submit: true, loading: busy }}
      panel={
        <Panel {...ADMIN_PANEL} footnote="Next: the 4 quick setup questions, then invite your team.">
          <GlassCard label="Your workspace">
            <div className="flex items-center gap-3 rounded-[16px] bg-white/95 px-4 py-3 shadow-[0_10px_24px_rgba(23,23,33,0.14)]">
              <LetterTile name={name || "A"} size={36} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[14px] font-semibold text-ink">{name || "Your company"}</span>
                <span className="text-[12px] text-ink/55">{(verified && cleanDomain) || "no domain"}</span>
              </span>
              {verified && autoJoin && <Pill tone="green">Auto-join on</Pill>}
            </div>
          </GlassCard>
          <StepList steps={ADMIN_STEPS} current={3} />
        </Panel>
      }
    >
      {error && <Notice>{error}</Notice>}
      <Field
        label="Company name"
        placeholder="Acme Inc"
        value={name}
        onChange={(e) => setName(e.target.value)}
        icon={<Icon.Building size={18} />}
        autoFocus
        error={touched && name.trim().length < 2 ? "Enter your company name." : null}
      />
      <Field
        label="Company domain"
        placeholder="acme.com"
        value={domain}
        onChange={(e) => setDomain(e.target.value)}
        icon={<Icon.Globe size={18} />}
        right={
          verified ? (
            <Pill tone="green">
              <Icon.Check size={12} strokeWidth={2.6} /> Verified
            </Pill>
          ) : null
        }
        hint={
          verified ? (
            <>
              <Icon.Check size={13} className="text-violet" /> Matches your work email, so we know it’s your company
            </>
          ) : cleanDomain ? (
            <>
              <Icon.Info size={13} className="text-[#C75C0A]" /> Only your own email domain ({myDomain || "unknown"}) can be verified. Teammates can still join by link or code.
            </>
          ) : (
            "Optional. Leave empty if your team uses personal emails."
          )
        }
      />
      <div className={`flex items-center gap-3.5 rounded-[18px] border border-[#c8c4c4]/90 bg-white/45 px-[18px] py-4 ${verified ? "" : "opacity-60"}`}>
        <IconTile size={40}>
          <Icon.Users size={20} />
        </IconTile>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px] font-medium text-ink">Let anyone with an @{cleanDomain || "company"} email ask to join</span>
          <span className="text-[13px] text-ink/60">You approve each request before they can see company data.</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={verified && autoJoin}
          aria-label="Allow requests to join by email domain"
          disabled={!verified}
          onClick={() => setAutoJoin((a) => !a)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition ${verified && autoJoin ? "bg-violet" : "bg-ink/20"}`}
        >
          <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${verified && autoJoin ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>
      <div className="flex flex-col gap-2.5">
        <span className="text-[13px] font-medium text-ink/75">Industry</span>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {INDUSTRIES.map((i) => {
            const on = industry === i;
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setIndustry(i)}
                className={`flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-[13px] font-medium transition ${
                  on ? "border-violet bg-violet text-white" : "border-[#c8c4c4]/90 bg-white/55 text-ink hover:bg-white/80"
                }`}
              >
                {on && <Icon.Check size={13} strokeWidth={2.6} />}
                {i}
              </button>
            );
          })}
        </div>
      </div>
    </AuthShell>
  );
}
