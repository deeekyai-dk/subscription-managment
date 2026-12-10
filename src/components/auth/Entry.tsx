"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthIcon, Icon } from "@/components/icons";
import { EMAIL_RE, saveSession } from "@/lib/auth";
import {
  Actions,
  AuthShell,
  Field,
  GlassCard,
  Heading,
  InfoCard,
  PasswordField,
  PrimaryButton,
  Radio,
  SocialButtons,
  Spacer,
  TextLink,
  TopBar,
} from "./ui";

const RENEWALS = [
  { app: "Figma Professional", letter: "F", bg: "#7156d9", fg: "#fff", when: "in 6 days" },
  { app: "Slack Pro", letter: "S", bg: "#c6ff00", fg: "#171721", when: "in 12 days" },
  { app: "Notion Plus", letter: "N", bg: "#171721", fg: "#fff", when: "in 19 days" },
];

export function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [keep, setKeep] = useState(true);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const emailErr = !email ? "Enter your work email" : !EMAIL_RE.test(email) ? "That doesn’t look like an email address" : "";
  const pwErr = !pw ? "Enter your password" : pw.length < 8 ? "Passwords are at least 8 characters" : "";

  function go() {
    setBusy(true);
    saveSession({ email: email || "priya@acme.com", signedIn: true });
    router.push("/dashboard");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (emailErr || pwErr) return;
    go();
  }

  return (
    <AuthShell
      sidebar={{
        title: "Welcome back",
        text: "Sign in to see your company’s tools, renewals and spend in one place.",
        card: (
          <GlassCard label="RENEWING THIS MONTH AT ACME">
            <div className="flex flex-col gap-3 rounded-[18px] bg-white/96 px-4 py-3.5 shadow-[0_10px_24px_rgba(23,23,33,0.18)]">
              {RENEWALS.map((r) => (
                <div key={r.app} className="flex items-center gap-3">
                  <span className="flex size-8 items-center justify-center rounded-[10px] text-sm font-semibold" style={{ background: r.bg, color: r.fg }}>
                    {r.letter}
                  </span>
                  <span className="flex-1 text-[13px] font-medium text-ink">{r.app}</span>
                  <span className="rounded-full bg-violet/12 px-2.5 py-1 text-xs font-medium text-violet">{r.when}</span>
                </div>
              ))}
            </div>
          </GlassCard>
        ),
        points: ["Sign in with Google or Microsoft", "Every new account verifies its email", "Admins approve who joins the company"],
        footer: "Trouble signing in? Ask your IT admin to resend your invite.",
      }}
    >
      <form onSubmit={submit} noValidate className="contents">
        <TopBar
          eyebrow="SIGN IN"
          right={
            <>
              New to Subnex? <TextLink href="/get-started">Create an account</TextLink>
            </>
          }
        />
        <Heading title="Sign in to Subnex" sub="Use your work account so we can take you straight to your company." />

        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <SocialButtons label="or sign in with email" onPick={go} />
          <Field
            label="Work email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value.trim())}
            icon={<AuthIcon.Mail size={17} />}
            error={tried ? emailErr : ""}
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            error={tried ? pwErr : ""}
          />
          <div className="flex items-center justify-between gap-4 text-sm">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink/75">
              <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="peer sr-only" />
              <span className="flex size-5 items-center justify-center rounded-md border-2 border-violet/50 text-transparent transition peer-checked:border-violet peer-checked:bg-violet peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-violet/40">
                <Icon.Check size={14} />
              </span>
              Keep me signed in
            </label>
            <TextLink onClick={() => setNote(email && EMAIL_RE.test(email) ? `We sent a reset link to ${email}.` : "Enter your work email first, then we’ll send a reset link.")}>
              Forgot password?
            </TextLink>
          </div>
          {note && (
            <p className="rounded-xl bg-white/50 px-4 py-3 text-[13px] text-ink/75" role="status">
              {note}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <InfoCard icon={<AuthIcon.Link size={20} />} title="Got an invite link?" text="Open it from your email to join your team." href="/join/invite" />
            <InfoCard icon={<AuthIcon.Key size={20} />} title="Have a company code?" text="Join with the code your IT admin shared." href="/join/code" />
          </div>
        </div>

        <Spacer />
        <Actions>
          <TextLink onClick={go}>
            <span className="flex items-center gap-2">
              <Icon.Shield size={17} />
              Sign in with company SSO
            </span>
          </TextLink>
          <PrimaryButton busy={busy}>Sign in</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

const PATHS = [
  {
    id: "create" as const,
    icon: <AuthIcon.Building size={22} />,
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

export function GetStarted() {
  const router = useRouter();
  const [pick, setPick] = useState<"create" | "join">("create");

  return (
    <AuthShell
      sidebar={{
        title: "Get started with Subnex",
        text: "Create a workspace for your company, or join the one your team already uses.",
        card: (
          <GlassCard label="TWO WAYS IN">
            {[
              { t: "Create a company", s: "5 steps · about 3 minutes", i: <AuthIcon.Building size={17} /> },
              { t: "Join your company", s: "4 steps · about 1 minute", i: <Icon.Users size={18} /> },
            ].map((r) => (
              <div key={r.t} className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">{r.i}</span>
                <span>
                  <span className="block text-sm font-semibold">{r.t}</span>
                  <span className="block text-xs text-white/60">{r.s}</span>
                </span>
              </div>
            ))}
          </GlassCard>
        ),
        points: ["Join with an invite link, email or code", "Admins approve everyone who joins", "Company data stays in its own workspace"],
        footer: "You can join more companies or switch workspaces later.",
      }}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/${pick}/account`);
        }}
      >
        <TopBar
          eyebrow="GET STARTED"
          right={
            <>
              Already have an account? <TextLink href="/">Sign in</TextLink>
            </>
          }
        />
        <Heading title="How do you want to start?" sub="Pick one. You can still invite people or join another company later." />

        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <div className="grid gap-5 sm:grid-cols-2" role="radiogroup" aria-label="How do you want to start?">
            {PATHS.map((p) => {
              const on = pick === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPick(p.id)}
                  onDoubleClick={() => router.push(`/${p.id}/account`)}
                  className={`flex flex-col gap-4 rounded-[18px] border-2 p-[22px] text-left transition ${
                    on ? "border-violet bg-white/92 shadow-[0_8px_24px_rgba(113,86,217,0.22)]" : "border-white/90 bg-white/45 hover:border-violet/40 hover:bg-white/70"
                  }`}
                >
                  <span className="flex items-start justify-between">
                    <span className="flex size-11 items-center justify-center rounded-[13px] bg-violet/12 text-violet [&_svg]:size-[22px]">{p.icon}</span>
                    <Radio on={on} />
                  </span>
                  <span className="flex flex-col gap-1.5">
                    <span className="text-lg font-semibold text-ink">{p.title}</span>
                    <span className="text-[13.5px] leading-[21px] text-ink/65">{p.text}</span>
                  </span>
                  <span className="h-px bg-ink/10" />
                  <span className="flex flex-col gap-2">
                    {p.points.map((pt) => (
                      <span key={pt} className="flex items-center gap-2.5 text-[13px] text-ink/80">
                        <span className="flex size-[18px] items-center justify-center rounded-full bg-violet/15 text-violet">
                          <Icon.Check size={11} />
                        </span>
                        {pt}
                      </span>
                    ))}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-ink/55">
                    <AuthIcon.Clock size={14} />
                    {p.time}
                  </span>
                </button>
              );
            })}
          </div>
          <InfoCard
            icon={<AuthIcon.Link size={20} />}
            title="Got an invite link?"
            text="Open it from your email and you’ll join your company straight away, no approval needed."
            href="/join/invite"
          />
        </div>

        <Spacer />
        <Actions>
          <span />
          <PrimaryButton>Continue</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}
