"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import {
  ADMIN_PANEL, ADMIN_STEPS, AuthShell, BackLink, GlassCard, InfoCard, INVITE_STEPS, JOIN_PANEL, JOIN_STEPS, Notice, Panel, StepList, TextLink,
} from "@/components/auth/ui";
import { supabase } from "@/lib/supabase/client";
import { afterVerify, friendlyError, type Flow } from "@/lib/flow";

const LEN = 6;

export default function VerifyPage() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const flow = (params.get("flow") as Flow) || "create";
  const token = params.get("token");
  const next = flow === "join" && params.get("code") === "1" ? "/onboarding/code" : afterVerify(flow, token);
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [wait, setWait] = useState(45);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // If the person confirmed by clicking the email link in another tab, move on.
  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange((_e: string, session: unknown) => {
      if (session) router.replace(next);
    });
    return () => data.subscription.unsubscribe();
  }, [router, next]);

  function setAt(i: number, v: string) {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      // Pasted the whole code.
      const arr = clean.slice(0, LEN).split("");
      const nextDigits = Array(LEN).fill("").map((_, k) => arr[k] ?? "");
      setDigits(nextDigits);
      refs.current[Math.min(arr.length, LEN - 1)]?.focus();
      if (arr.length === LEN) verify(nextDigits.join(""));
      return;
    }
    const d = [...digits];
    d[i] = clean;
    setDigits(d);
    if (clean && i < LEN - 1) refs.current[i + 1]?.focus();
    if (d.every(Boolean)) verify(d.join(""));
  }

  async function verify(code = digits.join("")) {
    setError(null);
    if (code.length < LEN) return setError("Enter all 6 digits.");
    setBusy(true);
    const { error } = await supabase().auth.verifyOtp({ email, token: code, type: "signup" });
    if (error) {
      setBusy(false);
      setDigits(Array(LEN).fill(""));
      refs.current[0]?.focus();
      return setError(friendlyError(error.message));
    }
    router.replace(next);
  }

  async function resend() {
    setError(null);
    const { error } = await supabase().auth.resend({ type: "signup", email });
    if (error) return setError(friendlyError(error.message));
    setInfo(`New code sent to ${email}.`);
    setWait(45);
  }

  const total = flow === "create" ? 5 : flow === "invite" ? 2 : 4;
  const panel =
    flow === "create" ? (
      <Panel {...ADMIN_PANEL} footnote="Takes about 3 minutes. You can invite more people later.">
        <GlassCard label="Keeping your company safe">
          <p className="text-[14px] leading-6 text-ink/80">Only verified emails can see company data. The code expires in 1 hour.</p>
        </GlassCard>
        <StepList steps={ADMIN_STEPS} current={2} />
      </Panel>
    ) : (
      <Panel {...JOIN_PANEL} footnote={`Signing up as ${email}`}>
        <GlassCard label="Keeping your company safe">
          <p className="text-[14px] leading-6 text-ink/80">Only verified emails can see company data. The code expires in 1 hour.</p>
        </GlassCard>
        <StepList steps={flow === "invite" ? INVITE_STEPS : JOIN_STEPS} current={flow === "invite" ? 2 : 3} />
      </Panel>
    );

  return (
    <AuthShell
      onSubmit={() => verify()}
      eyebrow={flow === "invite" ? "Verify your email" : `Step ${flow === "join" ? 3 : 2} of ${total}`}
      progress={flow === "invite" ? undefined : { step: flow === "join" ? 3 : 2, total }}
      topRight={<BackLink href={flow === "invite" && token ? `/invite/${token}` : `/signup?flow=${flow}`} />}
      title="Check your inbox"
      subtitle={`We sent a 6-digit code to ${email || "your email"}. Enter it below to verify your email.`}
      primary={{ label: "Verify email", submit: true, loading: busy }}
      panel={panel}
    >
      {error && <Notice>{error}</Notice>}
      {info && <Notice tone="success">{info}</Notice>}
      <div className="flex gap-3 sm:gap-4">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            onChange={(e) => setAt(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            }}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${i + 1}`}
            autoFocus={i === 0}
            className="h-[72px] short:h-[60px] w-full min-w-0 rounded-[16px] border border-[#c8c4c4]/90 bg-white/90 text-center text-[30px] font-semibold text-ink outline-none transition focus:border-[1.5px] focus:border-violet focus:shadow-[0_0_0_4px_rgba(113,86,217,0.14)] sm:h-[86px] sm:text-[34px]"
          />
        ))}
      </div>
      <p className="text-[13px] text-ink/60">
        <span className="font-medium text-ink/75">Didn’t get it?</span>{" "}
        {wait > 0 ? `Resend code in 0:${String(wait).padStart(2, "0")}` : <TextLink onClick={resend}>Resend code</TextLink>} ·{" "}
        <TextLink href={`/signup?flow=${flow}`}>Change email</TextLink>
      </p>
      <InfoCard
        icon={<Icon.Mail size={20} />}
        title="Can’t find the email?"
        text="Check your spam or promotions folder. You can also click the link in the email instead of typing the code."
      />
    </AuthShell>
  );
}
