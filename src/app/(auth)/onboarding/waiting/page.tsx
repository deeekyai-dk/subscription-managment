"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { AuthShell, InfoCard, JOIN_PANEL, JOIN_STEPS, Notice, Panel, Pill, StepList, TextLink } from "@/components/auth/ui";
import { PanelCompany } from "@/components/auth/CompanyBits";
import { supabase } from "@/lib/supabase/client";
import { useMe } from "@/lib/useMe";
import { rememberStep } from "@/lib/flow";

export default function WaitingPage() {
  const router = useRouter();
  const { me, memberships, reload } = useMe();
  const pending = memberships?.find((m) => m.status === "pending");
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => rememberStep("/onboarding/waiting"), []);

  useEffect(() => {
    if (!memberships) return;
    if (memberships.some((m) => m.status === "active")) router.replace("/dashboard");
    else if (!pending) router.replace("/onboarding/join");
  }, [memberships, pending, router]);

  // Check again every 30 seconds while the page is open.
  useEffect(() => {
    const t = setInterval(reload, 30000);
    return () => clearInterval(t);
  }, [reload]);

  async function check() {
    setChecking(true);
    reload();
    setTimeout(() => {
      setChecking(false);
      setNote("Still waiting for an admin. We’ll move you on as soon as you’re approved.");
    }, 900);
  }

  async function cancel() {
    if (!pending) return;
    await supabase().rpc("cancel_join_request", { p_company: pending.company_id });
    router.replace("/onboarding/join");
  }

  async function signOut() {
    await supabase().auth.signOut();
    router.replace("/signin");
  }

  const sent = pending ? new Date(pending.created_at) : null;
  const ago = sent ? Math.max(1, Math.round((Date.now() - sent.getTime()) / 60000)) : 0;

  return (
    <AuthShell
      eyebrow="Step 4 of 4"
      progress={{ step: 4, total: 4 }}
      topRight={<TextLink onClick={signOut}>Sign out</TextLink>}
      title="Waiting for admin approval"
      subtitle={`We’ve asked ${pending?.company_name ?? "your company"}’s admins to let you in. This usually takes less than a day.`}
      footerLeft={<TextLink onClick={cancel}>Cancel request</TextLink>}
      primary={{ label: "Check status", onClick: check, loading: checking }}
      panel={
        <Panel {...JOIN_PANEL} footnote={me ? `Signed in as ${me.email}` : undefined}>
          {pending && (
            <PanelCompany
              company={{ name: pending.company_name, domain: pending.domain, member_count: pending.member_count }}
              note={
                <>
                  <Icon.Clock size={13} className="text-violet" /> Request sent {ago < 60 ? `${ago} min` : `${Math.round(ago / 60)} h`} ago
                </>
              }
            />
          )}
          <StepList steps={JOIN_STEPS} current={4} />
        </Panel>
      }
    >
      {note && <Notice tone="info">{note}</Notice>}
      <div className="flex flex-col divide-y divide-ink/8 rounded-[20px] border border-[#c8c4c4]/90 bg-white/45 px-5">
        {[
          { done: true, title: "Account created", text: me?.email ?? "", tag: "Done" },
          { done: true, title: "Email verified", text: "Your email is confirmed", tag: "Done" },
          { done: false, title: "Admin approval", text: `Sent to ${pending?.company_name ?? "your company"}’s admins`, tag: "Pending" },
          { done: false, title: "Choose your role", text: "Unlocks once you’re approved", tag: null },
        ].map((s, i) => (
          <div key={s.title} className={`flex items-center gap-3.5 py-3.5 ${i === 3 ? "opacity-60" : ""}`}>
            <span
              className={`flex size-9 items-center justify-center rounded-full ${
                s.done ? "bg-violet/15 text-violet" : i === 2 ? "bg-violet/15 text-violet" : "border border-ink/20 text-[13px] text-ink/60"
              }`}
            >
              {s.done ? <Icon.Check size={16} /> : i === 2 ? <Icon.Clock size={16} /> : 4}
            </span>
            <span className="flex flex-1 flex-col">
              <span className="text-[14px] font-medium text-ink">{s.title}</span>
              <span className="text-[12px] text-ink/55">{s.text}</span>
            </span>
            {s.tag && <Pill tone={s.done ? "green" : "violet"}>{s.tag}</Pill>}
          </div>
        ))}
      </div>
      <InfoCard
        icon={<Icon.Key size={20} />}
        title="Have a company code?"
        text="Enter it to join straight away without waiting."
        action={
          <button type="button" onClick={() => router.push("/onboarding/code")} className="rounded-[12px] border border-[#c8c4c4]/90 bg-white px-4 py-2.5 text-[14px] font-bold text-ink shadow-sm">
            Enter code
          </button>
        }
      />
      <p className="flex items-center gap-2 text-[13px] text-ink/60">
        <Icon.Mail size={16} /> This page updates on its own once you’re approved.
      </p>
    </AuthShell>
  );
}
