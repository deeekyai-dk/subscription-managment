"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import {
  ADMIN_PANEL, ADMIN_STEPS, AuthShell, BackLink, Divider, Field, GlassCard, JOIN_PANEL, JOIN_STEPS, Notice, Panel, PasswordField,
  SocialButtons, StepList, TextLink, passwordScore,
} from "@/components/auth/ui";
import { supabase } from "@/lib/supabase/client";
import { afterVerify, callbackUrl, chosenRole, emailDomain, friendlyError, isEmail, isJoinRole, isWorkDomain, signInWith, type Flow } from "@/lib/flow";

export default function SignUpPage() {
  const router = useRouter();
  const params = useSearchParams();
  const flow: Flow = params.get("flow") === "join" ? "join" : "create";
  const wantsCode = params.get("code") === "1";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const domain = emailDomain(email);
  const total = flow === "create" ? 5 : 4;
  const step = flow === "create" ? 1 : 2;
  const roleParam = params.get("role");
  const next = flow === "join" && wantsCode ? "/onboarding/code" : afterVerify(flow);

  const errors = {
    name: name.trim().length < 2 ? "Enter your full name." : null,
    email: !isEmail(email) ? "Enter a valid work email." : null,
    password: password.length < 8 ? "Use at least 8 characters." : null,
  };

  async function submit() {
    setTouched(true);
    setError(null);
    if (errors.name || errors.email || errors.password) return;
    setBusy(true);
    const { data, error } = await supabase().auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim(), ...(flow === "join" ? { requested_role: isJoinRole(roleParam) ? roleParam : (chosenRole() ?? undefined) } : {}) }, emailRedirectTo: callbackUrl(next) },
    });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    // Supabase returns a user with no identities when the email is already registered.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setBusy(false);
      return setError("An account with this email already exists. Sign in instead.");
    }
    if (data.session) router.replace(next);
    else router.replace(`/verify?email=${encodeURIComponent(email.trim())}&flow=${flow}${wantsCode ? "&code=1" : ""}`);
  }

  async function social(p: "google" | "azure") {
    const err = await signInWith(p, next);
    if (err) setError(err);
  }

  const panel =
    flow === "create" ? (
      <Panel {...ADMIN_PANEL} footnote="Takes about 3 minutes. You can invite more people later.">
        <GlassCard label="Why a work email?">
          <p className="text-[14px] leading-6 text-ink/80">Teammates who sign up with the same domain can find your company and ask to join.</p>
          <span className="flex w-fit items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-ink">
            <Icon.Globe size={14} className="text-violet" /> @{isWorkDomain(domain) ? domain : "acme.com"}
          </span>
        </GlassCard>
        <StepList steps={ADMIN_STEPS} current={1} />
      </Panel>
    ) : (
      <Panel {...JOIN_PANEL} footnote="Use the email your company gave you so we can match you to your team.">
        <GlassCard label="Three ways to join">
          <p className="text-[14px] leading-6 text-ink/80">We match your work email to your company, or you can enter the code your IT admin shared.</p>
        </GlassCard>
        <StepList steps={JOIN_STEPS} current={2} />
      </Panel>
    );

  return (
    <AuthShell
      onSubmit={submit}
      eyebrow={`Step ${step} of ${total}`}
      progress={{ step, total }}
      topRight={
        <>
          Already have an account? <TextLink href="/signin">Sign in</TextLink>
        </>
      }
      title="Create your account"
      subtitle="Use your work email so your teammates can find your company later."
      primary={{ label: "Create account", submit: true, loading: busy }}
      footerLeft={
        flow === "join" ? (
          <BackLink href={`/start/role${isJoinRole(roleParam) ? `?role=${roleParam}` : ""}`} />
        ) : (
          <TextLink href="/start">Joining a company instead?</TextLink>
        )
      }
      panel={panel}
    >
      {error && (
        <Notice>
          {error} {error.includes("Sign in") && <TextLink href="/signin">Go to sign in</TextLink>}
        </Notice>
      )}
      <SocialButtons onGoogle={() => social("google")} onMicrosoft={() => social("azure")} />
      <Divider>or sign up with email</Divider>
      <Field label="Full name" autoComplete="name" placeholder="Priya Nair" value={name} onChange={(e) => setName(e.target.value)} error={touched ? errors.name : null} />
      <Field
        label="Work email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        icon={<Icon.Mail size={18} />}
        error={touched ? errors.email : null}
        hint={
          domain ? (
            isWorkDomain(domain) ? (
              <>
                <Icon.Globe size={14} className="text-violet" /> We’ll use {domain} to help teammates find your company
              </>
            ) : (
              <>
                <Icon.Info size={14} className="text-[#C75C0A]" /> Personal email works, but teammates won’t find your company by domain
              </>
            )
          ) : null
        }
      />
      <PasswordField value={password} onChange={setPassword} strength autoComplete="new-password" error={touched ? errors.password : null} />
      <p className="text-[13px] text-ink/60">
        Subnex is in beta. By creating an account you agree to our{" "}
        <a href="/privacy" target="_blank" className="font-semibold text-violet hover:underline">
          privacy note
        </a>
        .
        {password && passwordScore(password) < 2 ? " Tip: a longer password with numbers is safer." : ""}
      </p>
    </AuthShell>
  );
}
