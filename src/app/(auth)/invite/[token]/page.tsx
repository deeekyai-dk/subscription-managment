"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { LetterTile } from "@/components/brand";
import { AuthShell, Divider, Field, GlassCard, INVITE_STEPS, Notice, Panel, PasswordField, Pill, SocialButtons, Spinner, StepList, TextLink } from "@/components/auth/ui";
import { PanelCompany, membersLabel } from "@/components/auth/CompanyBits";
import { supabase } from "@/lib/supabase/client";
import { callbackUrl, friendlyError, isEmail, signInWith } from "@/lib/flow";

type Invite = {
  company_id: string;
  company_name: string;
  domain: string | null;
  member_count: number;
  email: string | null;
  full_name: string | null;
  role: string;
  inviter: string | null;
  expired: boolean;
  accepted: boolean;
};

const ROLE_LABEL: Record<string, string> = { employee: "Employee", manager: "Team lead", finance: "Finance", admin: "Admin", owner: "Admin" };

export default function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const [invite, setInvite] = useState<Invite | null | undefined>(undefined);
  const [signedInAs, setSignedInAs] = useState<string | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoTried = useRef(false);

  useEffect(() => {
    (async () => {
      const sb = supabase();
      const [{ data: u }, personal] = await Promise.all([sb.auth.getUser(), sb.rpc("get_invite", { p_token: token })]);
      setSignedInAs(u.user?.email ?? null);
      let inv = (personal.data as Invite[] | null)?.[0] ?? null;
      if (!inv) {
        const link = await sb.rpc("get_invite_link", { p_token: token });
        const l = (link.data as { company_id: string; company_name: string; domain: string | null; member_count: number }[] | null)?.[0];
        if (l) inv = { ...l, email: null, full_name: null, role: "employee", inviter: null, expired: false, accepted: false };
      }
      setInvite(inv);
      if (inv?.email) setEmail(inv.email);
      if (inv?.full_name) setName(inv.full_name);
    })();
  }, [token]);

  async function accept() {
    setError(null);
    setBusy(true);
    const { error } = await supabase().rpc("accept_invite", { p_token: token });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    router.replace("/onboarding/role");
  }

  // Coming back from email verification: accept straight away.
  useEffect(() => {
    if (params.get("accept") === "1" && signedInAs && invite && !autoTried.current) {
      autoTried.current = true;
      accept();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, signedInAs, invite]);

  async function signUp() {
    setError(null);
    if (name.trim().length < 2) return setError("Enter your full name.");
    if (!isEmail(email)) return setError("Enter your work email.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    setBusy(true);
    const next = `/invite/${token}?accept=1`;
    const { data, error } = await supabase().auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: callbackUrl(next) },
    });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    if (data.user && data.user.identities?.length === 0) {
      setBusy(false);
      return setError("You already have a Subnex account. Sign in, then open this invite link again.");
    }
    if (data.session) return accept();
    router.replace(`/verify?email=${encodeURIComponent(email.trim())}&flow=invite&token=${token}`);
  }

  async function social(p: "google" | "azure") {
    const err = await signInWith(p, `/invite/${token}?accept=1`);
    if (err) setError(err);
  }

  async function signOut() {
    await supabase().auth.signOut();
    setSignedInAs(null);
  }

  if (invite === undefined || signedInAs === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-lavender text-ink/60">
        <Spinner /> Opening your invite…
      </div>
    );
  }

  const bad = !invite || invite.expired || invite.accepted;
  const company = invite?.company_name ?? "your company";
  const panel = (
    <Panel
      title={invite ? `You’re invited to ${company}` : "This invite can’t be used"}
      text="Accept the invite to see the tools you use and request new ones."
      footnote="Invites expire after 7 days. Ask your admin for a new one if yours has."
    >
      {invite ? (
        <PanelCompany
          company={{ name: invite.company_name, domain: invite.domain, member_count: invite.member_count }}
          note={
            invite.inviter ? (
              <>
                <Icon.Mail size={13} className="text-[#8fbf00]" /> Invited by {invite.inviter}
              </>
            ) : (
              <>
                <Icon.Link size={13} className="text-[#8fbf00]" /> Company invite link
              </>
            )
          }
        />
      ) : (
        <GlassCard label="What to do">
          <p className="text-[14px] text-ink/80">Ask your IT admin for a new invite link or the company join code.</p>
        </GlassCard>
      )}
      <StepList steps={INVITE_STEPS} current={1} />
    </Panel>
  );

  if (bad) {
    return (
      <AuthShell
        eyebrow="You’re invited"
        title={!invite ? "This invite link isn’t valid" : invite.accepted ? "This invite was already used" : "This invite has expired"}
        subtitle="Ask your admin for a new link, or join with your company code."
        primary={{ label: "Join with a code", onClick: () => router.push(signedInAs ? "/onboarding/code" : "/signup?flow=join&code=1") }}
        footerLeft={<TextLink href="/signin">Sign in instead</TextLink>}
        panel={panel}
      />
    );
  }

  const header = (
    <div className="flex items-center gap-3.5 rounded-[18px] border border-violet bg-white/90 px-[18px] py-4 shadow-[0_10px_24px_rgba(113,86,217,0.12)]">
      <LetterTile name={company} size={48} radius={12} />
      <span className="flex flex-1 flex-col">
        <span className="text-[17px] font-semibold text-ink">{company}</span>
        <span className="text-[13px] text-ink/60">{membersLabel({ name: invite.company_name, domain: invite.domain, member_count: invite.member_count })}</span>
      </span>
      <Pill>Joining as {ROLE_LABEL[invite.role] ?? "Employee"}</Pill>
    </div>
  );

  if (signedInAs) {
    return (
      <AuthShell
        eyebrow="You’re invited"
        topRight={<TextLink onClick={signOut}>Not you? Sign out</TextLink>}
        title={`Join ${company} on Subnex`}
        subtitle={`You’re signed in as ${signedInAs}.`}
        footerLeft={
          <span className="flex items-center gap-2 text-[14px] text-ink/70">
            <Icon.Shield size={16} className="text-[#16996A]" /> Invited people skip admin approval
          </span>
        }
        primary={{ label: "Accept & join", onClick: accept, loading: busy }}
        panel={panel}
      >
        {error && <Notice>{error}</Notice>}
        {header}
      </AuthShell>
    );
  }

  return (
    <AuthShell
      onSubmit={signUp}
      eyebrow="You’re invited"
      topRight={
        <>
          {invite.full_name ? `Not ${invite.full_name.split(" ")[0]}? ` : "Have an account? "}
          <TextLink href={`/signin?next=${encodeURIComponent(`/invite/${token}?accept=1`)}`}>Sign in</TextLink>
        </>
      }
      title={`Join ${company} on Subnex`}
      subtitle={invite.inviter ? `${invite.inviter} invited you. Set up your account to accept.` : "Set up your account to accept."}
      footerLeft={
        <span className="flex items-center gap-2 text-[14px] text-ink/70">
          <Icon.Shield size={16} className="text-[#16996A]" /> Invited people skip admin approval
        </span>
      }
      primary={{ label: "Accept & join", submit: true, loading: busy }}
      panel={panel}
    >
      {error && <Notice>{error}</Notice>}
      {header}
      <SocialButtons onGoogle={() => social("google")} onMicrosoft={() => social("azure")} />
      <Divider>or set a password</Divider>
      <Field
        label="Work email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        readOnly={Boolean(invite.email)}
        icon={<Icon.Mail size={18} />}
        right={
          invite.email ? (
            <span className="flex items-center gap-1.5 text-[12px] text-ink/55">
              <Icon.Lock size={13} /> From your invite
            </span>
          ) : null
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <PasswordField label="Create password" value={password} onChange={setPassword} autoComplete="new-password" />
      </div>
    </AuthShell>
  );
}
