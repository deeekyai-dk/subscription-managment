"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { AvatarStack, LetterTile } from "@/components/brand";
import { AuthShell, BackLink, ChoiceRow, JOIN_PANEL, JOIN_STEPS, Notice, Panel, Spinner, StepList, GlassCard } from "@/components/auth/ui";
import { PanelCompany, membersLabel } from "@/components/auth/CompanyBits";
import { supabase } from "@/lib/supabase/client";
import { applyChosenRole, friendlyError, rememberStep } from "@/lib/flow";
import { useMe } from "@/lib/useMe";

type Found = { id: string; name: string; domain: string | null; member_count: number; admin_names: string[] };

export default function JoinCompanyPage() {
  const router = useRouter();
  const { me, memberships } = useMe();
  const [found, setFound] = useState<Found | null | undefined>(undefined);
  const [choice, setChoice] = useState<"request" | "code" | "create">("request");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => rememberStep("/onboarding/join"), []);

  useEffect(() => {
    if (!memberships) return;
    if (memberships.some((m) => m.status === "active")) return router.replace("/dashboard");
    if (memberships.some((m) => m.status === "pending")) return router.replace("/onboarding/waiting");
    supabase()
      .rpc("find_company_for_me")
      .then(({ data }: { data: Found[] | null }) => {
        const f = data?.[0] ?? null;
        setFound(f);
        if (!f) setChoice("code");
      });
  }, [memberships, router]);

  async function next() {
    setError(null);
    if (choice === "code") return router.push("/onboarding/code");
    if (choice === "create") return router.push("/onboarding/company");
    if (!found) return;
    setBusy(true);
    const { error } = await supabase().rpc("request_to_join", { p_company: found.id });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    await applyChosenRole(found.id);
    router.replace("/onboarding/waiting");
  }

  const loading = found === undefined;

  return (
    <AuthShell
      eyebrow="Step 4 of 4"
      progress={{ step: 4, total: 4 }}
      topRight={<BackLink href="/start" />}
      title={loading ? "Looking for your company…" : found ? "We found your company" : "Join your company"}
      subtitle={
        loading
          ? "Checking your email domain."
          : found
            ? `${me?.email} matches a company that already uses Subnex.`
            : `We couldn’t match ${me?.email ?? "your email"} to a company. Use the code from your IT admin, or create your company.`
      }
      primary={{
        label: choice === "request" ? "Request to join" : choice === "code" ? "Enter company code" : "Create a company",
        onClick: next,
        loading: busy,
        disabled: loading,
      }}
      panel={
        <Panel {...JOIN_PANEL} footnote={me ? `Signed in as ${me.email}` : undefined}>
          {found ? (
            <PanelCompany
              company={found}
              names={found.admin_names}
              note={
                <>
                  <Icon.Check size={13} className="text-violet" /> Matched by your email domain
                </>
              }
            />
          ) : (
            <GlassCard label="No match yet">
              <p className="text-[14px] leading-6 text-ink/80">Ask your IT admin for an invite link or the company join code.</p>
            </GlassCard>
          )}
          <StepList steps={JOIN_STEPS} current={4} />
        </Panel>
      }
    >
      {error && <Notice>{error}</Notice>}
      {loading ? (
        <div className="flex items-center gap-3 text-ink/60">
          <Spinner /> Checking…
        </div>
      ) : (
        <div role="radiogroup" className="flex flex-col gap-3">
          {found && (
            <ChoiceRow
              selected={choice === "request"}
              onSelect={() => setChoice("request")}
              leading={<LetterTile name={found.name} size={48} radius={12} />}
              title={<span className="text-[17px] font-semibold">{found.name}</span>}
              text={
                <span className="flex flex-col gap-1">
                  <span>{membersLabel(found)}</span>
                  {found.admin_names.length > 0 && (
                    <span className="flex items-center gap-2">
                      <AvatarStack names={found.admin_names} size={18} />
                      {found.admin_names[0]}
                      {found.admin_names.length > 1 ? ` and ${found.admin_names.length - 1} other admin${found.admin_names.length > 2 ? "s" : ""}` : " (admin)"}
                    </span>
                  )}
                </span>
              }
            />
          )}
          <ChoiceRow
            selected={choice === "code"}
            onSelect={() => setChoice("code")}
            icon={<Icon.Key size={20} />}
            title={found ? "Join with a company code instead" : "Join with a company code"}
            text="Use the code your IT admin shared to join straight away."
          />
          <ChoiceRow
            selected={choice === "create"}
            onSelect={() => setChoice("create")}
            icon={<Icon.Building size={20} />}
            title="Create a new company"
            text="For when your company isn’t on Subnex yet."
          />
          {found && (
            <div className="flex items-center gap-2.5 rounded-[14px] bg-violet/8 px-4 py-3 text-[13px] text-ink/70">
              <Icon.Shield size={16} className="text-violet" /> An admin approves new members before they can see any company data.
            </div>
          )}
        </div>
      )}
    </AuthShell>
  );
}
