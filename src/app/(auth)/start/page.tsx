"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { AuthShell, Check, GlassCard, IconTile, InfoCard, Panel, TextLink, TrustPoints } from "@/components/auth/ui";

const OPTIONS = [
  {
    id: "create" as const,
    icon: <Icon.Building size={22} />,
    title: "Create a new company",
    text: "Set up Subnex for your company and invite your team.",
    points: ["Track every subscription and renewal", "Invite teammates and approve access", "You become the workspace admin"],
    time: "About 3 minutes",
  },
  {
    id: "join" as const,
    icon: <Icon.Users size={22} />,
    title: "Join my company",
    text: "Your company already uses Subnex and you want in.",
    points: ["Join by invite link, work email or code", "See the tools you already have", "Request new tools in a click"],
    time: "About 1 minute",
  },
];

export default function StartPage() {
  const router = useRouter();
  const [choice, setChoice] = useState<"create" | "join">("create");
  const [hint, setHint] = useState(false);

  return (
    <AuthShell
      eyebrow="Get started"
      topRight={
        <>
          Already have an account? <TextLink href="/signin">Sign in</TextLink>
        </>
      }
      title="How do you want to start?"
      subtitle="Pick one. You can still invite people or join another company later."
      primary={{ label: "Continue", onClick: () => router.push(choice === "join" ? "/start/role" : "/signup?flow=create") }}
      panel={
        <Panel title="Get started with Subnex" text="Create a workspace for your company, or join the one your team already uses." footnote="You can join more companies or switch workspaces later.">
          <GlassCard label="Two ways in">
            {[
              [<Icon.Building key="b" size={18} />, "Create a company", "5 steps · about 3 minutes"],
              [<Icon.Users key="u" size={18} />, "Join your company", "4 steps · about 1 minute"],
            ].map(([ic, t, s]) => (
              <div key={t as string} className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-[10px] bg-white text-violet">{ic}</span>
                <span className="flex flex-col">
                  <span className="text-[14px] font-semibold text-ink">{t}</span>
                  <span className="text-[12px] text-ink/60">{s}</span>
                </span>
              </div>
            ))}
          </GlassCard>
          <TrustPoints items={["Join with an invite link, email or code", "Admins approve everyone who joins", "Company data stays in its own workspace"]} />
        </Panel>
      }
    >
      <div role="radiogroup" className="grid gap-4 sm:grid-cols-2">
        {OPTIONS.map((o) => {
          const on = choice === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setChoice(o.id)}
              onDoubleClick={() => router.push(o.id === "join" ? "/start/role" : "/signup?flow=create")}
              className={`flex flex-col gap-4 rounded-[20px] border p-5 text-left transition ${
                on ? "border-violet bg-white/90 shadow-[0_10px_24px_rgba(113,86,217,0.12)]" : "border-[#c8c4c4]/90 bg-white/45 hover:bg-white/65"
              }`}
            >
              <span className="flex items-start justify-between">
                <IconTile size={40}>{o.icon}</IconTile>
                <Check selected={on} />
              </span>
              <span className="flex flex-col gap-1.5">
                <span className="text-[18px] font-medium text-ink">{o.title}</span>
                <span className="text-[13px] leading-5 text-ink/60">{o.text}</span>
              </span>
              <span className="h-px bg-ink/10" />
              <span className="flex flex-col gap-2">
                {o.points.map((p) => (
                  <span key={p} className="flex items-center gap-2 text-[13px] text-ink/75">
                    <span className="flex size-4 items-center justify-center rounded-full bg-violet/15 text-violet">
                      <Icon.Check size={10} strokeWidth={2.6} />
                    </span>
                    {p}
                  </span>
                ))}
              </span>
              <span className="flex items-center gap-1.5 text-[12px] text-ink/55">
                <Icon.Clock size={13} /> {o.time}
              </span>
            </button>
          );
        })}
      </div>
      <InfoCard
        icon={<Icon.Link size={20} />}
        title="Got an invite link?"
        text={hint ? "Open the link from your invite email in this browser. It signs you up and joins you to your company." : "Open it from your email and you’ll join your company straight away, no approval needed."}
        onClick={() => setHint(true)}
      />
    </AuthShell>
  );
}
