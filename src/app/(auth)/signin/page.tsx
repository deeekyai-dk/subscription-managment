"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { LetterTile } from "@/components/brand";
import {
  AuthShell, Divider, Field, GlassCard, InfoCard, Notice, Panel, PasswordField, Pill, SocialButtons, TextLink, TrustPoints,
} from "@/components/auth/ui";
import { supabase } from "@/lib/supabase/client";
import { callbackUrl, friendlyError, isEmail, routeForMe, signInWith } from "@/lib/flow";

export default function SignInPage() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error"));
  const [info, setInfo] = useState<string | null>(null);
  const [hint, setHint] = useState<"invite" | null>(null);

  async function submit() {
    setError(null);
    setInfo(null);
    if (!isEmail(email)) return setError("Enter your work email.");
    if (!password) return setError("Enter your password.");
    setBusy(true);
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    // "Keep me signed in" off: the app signs out when this browser tab session ends.
    if (keep) localStorage.removeItem("subnex.session-only");
    else {
      localStorage.setItem("subnex.session-only", "1");
      sessionStorage.setItem("subnex.alive", "1");
    }
    router.replace(next && next.startsWith("/") ? next : await routeForMe());
  }

  async function forgot() {
    setError(null);
    if (!isEmail(email)) return setError("Type your work email above, then press Forgot password again.");
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: callbackUrl("/reset-password") });
    if (error) setError(friendlyError(error.message));
    else setInfo(`We sent a reset link to ${email.trim()}. Open it on this device to choose a new password.`);
  }

  async function social(p: "google" | "azure") {
    const err = await signInWith(p, "/dashboard");
    if (err) setError(err);
  }

  return (
    <AuthShell
      onSubmit={submit}
      eyebrow="Sign in"
      topRight={
        <>
          New to Subnex? <TextLink href="/start">Create an account</TextLink>
        </>
      }
      title="Sign in to Subnex"
      subtitle="Use your work account so we can take you straight to your company."
      footerLeft={
        <button type="button" onClick={() => social("azure")} className="flex items-center gap-2 text-[14px] font-semibold text-violet hover:underline">
          <Icon.Shield size={18} /> Sign in with company SSO
        </button>
      }
      primary={{ label: "Sign in", submit: true, loading: busy }}
      panel={
        <Panel
          title="Welcome back"
          text="Sign in to see your company’s tools, renewals and spend in one place."
          footnote="Trouble signing in? Ask your IT admin to resend your invite."
        >
          <GlassCard label="Renewing this month at Acme">
            <div className="flex flex-col gap-3 rounded-[18px] bg-white/95 px-4 py-3.5 shadow-[0_10px_24px_rgba(23,23,33,0.18)]">
              {[
                ["Figma Professional", "in 6 days", "#7156D9", "#fff"],
                ["Slack Pro", "in 12 days", "#C6FF00", "#171721"],
                ["Notion Plus", "in 19 days", "#171721", "#fff"],
              ].map(([n, d, bg, fg]) => (
                <div key={n} className="flex items-center gap-3">
                  <LetterTile name={n} bg={bg} fg={fg} />
                  <span className="flex-1 text-[13px] font-medium text-ink">{n}</span>
                  <Pill>{d}</Pill>
                </div>
              ))}
            </div>
          </GlassCard>
          <TrustPoints items={["Sign in with Google or Microsoft", "Every new account verifies its email", "Admins approve who joins the company"]} />
        </Panel>
      }
    >
      {error && <Notice>{error}</Notice>}
      {info && <Notice tone="success">{info}</Notice>}
      <SocialButtons onGoogle={() => social("google")} onMicrosoft={() => social("azure")} />
      <Divider>or sign in with email</Divider>
      <Field
        label="Work email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        icon={<Icon.Mail size={18} />}
      />
      <PasswordField value={password} onChange={setPassword} />
      <div className="flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-2.5 text-[14px] font-medium text-ink/75">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-5 accent-violet" />
          Keep me signed in
        </label>
        <TextLink onClick={forgot}>Forgot password?</TextLink>
      </div>
      <div className="flex flex-col gap-5 sm:flex-row">
        <InfoCard
          icon={<Icon.Link size={20} />}
          title="Got an invite link?"
          text={hint === "invite" ? "Open the link in your invite email. It brings you straight here." : "Open it from your email to join your team."}
          onClick={() => setHint("invite")}
        />
        <InfoCard
          icon={<Icon.Key size={20} />}
          title="Have a company code?"
          text="Join with the code your IT admin shared."
          onClick={() => router.push("/signup?flow=join&code=1")}
        />
      </div>
    </AuthShell>
  );
}
