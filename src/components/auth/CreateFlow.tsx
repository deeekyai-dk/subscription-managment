"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AuthIcon, Icon } from "@/components/icons";
import { DEFAULT_SESSION, EMAIL_RE, domainOf, initials, loadSession, passwordScore, saveSession, type AuthSession } from "@/lib/auth";
import {
  Actions,
  Avatars,
  AuthShell,
  BackLink,
  CodeInput,
  CompanyMark,
  Field,
  GlassCard,
  Heading,
  InfoCard,
  PasswordField,
  Pill,
  PrimaryButton,
  Progress,
  SocialButtons,
  Spacer,
  TextLink,
  TopBar,
  type SidebarProps,
} from "./ui";

export type Path = "create" | "join";

export const CREATE_STEPS = ["Create account", "Verify email", "Company details", "Set up workspace", "Invite team"];
export const JOIN_STEPS = ["Create account", "Verify email", "Join company", "Your role"];

let cache: { raw: string | null; value: AuthSession } = { raw: null, value: DEFAULT_SESSION };
function readSession(): AuthSession {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem("subnex.session");
  } catch {
    /* storage unavailable */
  }
  if (raw !== cache.raw) cache = { raw, value: loadSession() };
  return cache.value;
}
const noSubscribe = () => () => {};

/** The saved sign-up session; the server render uses the defaults so HTML matches. */
export function useSession() {
  return useSyncExternalStore(noSubscribe, readSession, () => DEFAULT_SESSION);
}

export function createSidebar(current: number, card: React.ReactNode, footer = "Takes about 3 minutes. You can invite more people later."): SidebarProps {
  return {
    title: "Create your company workspace",
    text: "Five short steps and every subscription your team pays for is in one place.",
    card,
    steps: { labels: CREATE_STEPS, current },
    footer,
  };
}

export function joinSidebar(current: number, card: React.ReactNode, email: string): SidebarProps {
  return {
    title: "Join your team on Subnex",
    text: "Connect to your company so you can see your tools and request access.",
    card,
    steps: { labels: JOIN_STEPS, current },
    footer: `Signed in as ${email}`,
  };
}

/* ---------- 1. Create account (both paths) ---------- */

export function CreateAccount({ path }: { path: Path }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [tried, setTried] = useState(false);
  const total = path === "create" ? 5 : 4;
  const domain = domainOf(email) || "acme.com";

  const errs = {
    name: name.trim().length < 2 ? "Enter your full name" : "",
    email: !email ? "Enter your work email" : !EMAIL_RE.test(email) ? "That doesn’t look like an email address" : "",
    pw: pw.length < 8 ? "Use at least 8 characters" : "",
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (errs.name || errs.email || errs.pw) return;
    saveSession({ name: name.trim(), email, domain: domainOf(email) });
    router.push(`/${path}/verify`);
  }

  function social() {
    // Google and Microsoft accounts are already verified, so the code step is skipped.
    saveSession({ name: "Priya Nair", email: "priya@acme.com", domain: "acme.com" });
    router.push(path === "create" ? "/create/company" : "/join/company");
  }

  const card = (
    <GlassCard label="WHY A WORK EMAIL?">
      <p className="text-sm font-medium leading-[22px]">
        {path === "create"
          ? "Teammates who sign up with the same domain can find your company and ask to join."
          : "We use your email domain to find the company you work for."}
      </p>
      <span className="flex w-fit items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-medium">
        <span className="flex size-4 items-center justify-center rounded-full bg-lime/25 text-lime">
          <AuthIcon.Globe size={12} />
        </span>
        @{domain}
      </span>
    </GlassCard>
  );

  return (
    <AuthShell sidebar={path === "create" ? createSidebar(0, card) : joinSidebar(0, card, email || "your work email")}>
      <form onSubmit={submit} noValidate className="contents">
        <TopBar
          eyebrow={`STEP 1 OF ${total}`}
          right={
            <>
              Already have an account? <TextLink href="/">Sign in</TextLink>
            </>
          }
        />
        <Progress total={total} current={0} />
        <Heading title="Create your account" sub="Use your work email so your teammates can find your company later." />
        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <SocialButtons label="or sign up with email" onPick={social} />
          <Field label="Full name" name="name" autoComplete="name" placeholder="Priya Nair" value={name} onChange={(e) => setName(e.target.value)} error={tried ? errs.name : ""} />
          <Field
            label="Work email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value.trim())}
            icon={<AuthIcon.Mail size={18} />}
            error={tried ? errs.email : ""}
            hint={
              EMAIL_RE.test(email) && (
                <span className="flex items-center gap-1.5">
                  <AuthIcon.Globe size={13} className="text-violet" />
                  We’ll use {domain} to help teammates find your company
                </span>
              )
            }
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            meter={passwordScore(pw)}
            error={tried ? errs.pw : ""}
          />
          <p className="text-[13px] text-ink/60">By creating an account you agree to the Terms of Service and Privacy Policy.</p>
        </div>
        <Spacer />
        <Actions>
          <span />
          <PrimaryButton>Create account</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

/* ---------- 2. Verify email (both paths) ---------- */

export function VerifyEmail({ path }: { path: Path }) {
  const router = useRouter();
  const s = useSession();
  const [code, setCode] = useState("");
  const [left, setLeft] = useState(42);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const total = path === "create" ? 5 : 4;

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  function verify(c: string) {
    if (c.length < 6 || busy) return;
    setBusy(true);
    setTimeout(() => router.push(path === "create" ? "/create/company" : "/join/company"), 450);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    verify(code);
  }

  function onCode(c: string) {
    setCode(c);
    // Verify as soon as the sixth digit is in.
    if (c.length === 6) verify(c);
  }

  const card = (
    <GlassCard label={`KEEPING ${s.company.toUpperCase().replace(/ INC$/, "")} SAFE`}>
      <p className="text-sm font-medium leading-[22px]">Only verified emails can see company data. The code expires in 10 minutes.</p>
    </GlassCard>
  );

  return (
    <AuthShell sidebar={path === "create" ? createSidebar(1, card) : joinSidebar(1, card, s.email)}>
      <form onSubmit={submit} className="contents">
        <TopBar eyebrow={`STEP 2 OF ${total}`} right={<BackLink href={`/${path}/account`} />} />
        <Progress total={total} current={1} />
        <Heading title="Check your inbox" sub={`We sent a 6-digit code to ${s.email}. Enter it below to verify your email.`} />
        <div className="animate-rise flex flex-col gap-6" style={{ animationDelay: "60ms" }}>
          <CodeInput length={6} value={code} onChange={onCode} label="Verification code" />
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-ink/60">
            Didn’t get it?
            {left > 0 ? (
              <span>Resend code in 0:{String(left).padStart(2, "0")}</span>
            ) : (
              <TextLink
                onClick={() => {
                  setLeft(42);
                  setSent(true);
                }}
              >
                Resend code
              </TextLink>
            )}
            <span>·</span>
            <TextLink href={`/${path}/account`}>Change email</TextLink>
            {sent && <span className="text-[#23804a]">New code sent</span>}
          </p>
          <InfoCard
            icon={<AuthIcon.Mail size={20} />}
            title="Can’t find the email?"
            text="Check your spam or promotions folder. The email comes from Subnex with the subject “Your Subnex code”."
          />
          <p className="text-xs text-ink/50">Demo: any 6 digits work.</p>
        </div>
        <Spacer />
        <Actions>
          <span />
          <PrimaryButton disabled={code.length < 6} busy={busy}>
            Verify email
          </PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

/* ---------- 3. Company details ---------- */

const INDUSTRIES = ["Software & tech", "Finance", "Healthcare", "Retail", "Manufacturing", "Education", "Other"];

export function CompanyDetails() {
  const router = useRouter();
  const s = useSession();
  const [company, setCompany] = useState("");
  const [industry, setIndustry] = useState("Software & tech");
  const [autoJoin, setAutoJoin] = useState(true);
  const [tried, setTried] = useState(false);
  const domain = s.domain || "acme.com";
  const name = company.trim() || s.company;
  const err = company.trim().length < 2 ? "Enter your company’s name" : "";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (err) return;
    saveSession({ company: company.trim(), industry, autoJoin });
    router.push("/create/setup");
  }

  const card = (
    <GlassCard label="YOUR WORKSPACE">
      <div className="flex items-center gap-3 rounded-[18px] bg-white/96 px-4 py-3.5 text-ink shadow-[0_10px_24px_rgba(23,23,33,0.18)]">
        <CompanyMark letter={name[0]?.toUpperCase()} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="text-xs text-ink/55">{domain}</p>
        </div>
        <Pill tone={autoJoin ? "green" : "violet"}>{autoJoin ? "Auto-join on" : "Invite only"}</Pill>
      </div>
    </GlassCard>
  );

  return (
    <AuthShell sidebar={createSidebar(2, card, "Next: the 4 quick setup questions, then invite your team.")}>
      <form onSubmit={submit} noValidate className="contents">
        <TopBar eyebrow="STEP 3 OF 5" right={<BackLink href="/create/verify" />} />
        <Progress total={5} current={2} />
        <Heading title="Tell us about your company" sub="This creates your workspace. Teammates see this name when they join." />
        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <Field
            label="Company name"
            name="company"
            autoComplete="organization"
            placeholder="Acme Inc"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            icon={<AuthIcon.Building size={18} />}
            error={tried ? err : ""}
          />
          <Field
            label="Company domain"
            name="domain"
            value={domain}
            readOnly
            icon={<AuthIcon.Globe size={18} />}
            trailing={
              <Pill tone="green">
                <Icon.Check size={12} /> Verified
              </Pill>
            }
            hint={
              <span className="flex items-center gap-1.5">
                <Icon.Check size={13} className="text-[#23804a]" />
                Matches your work email, so we know it’s your company
              </span>
            }
          />
          <label className="flex cursor-pointer items-center gap-3.5 rounded-[20px] border-2 border-white/90 bg-white/45 px-[18px] py-4 transition hover:bg-white/70">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet/12 text-violet">
              <Icon.Users size={20} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[15px] font-medium text-ink">Let anyone with an @{domain} email ask to join</span>
              <span className="text-[13px] text-ink/60">You approve each request before they can see company data.</span>
            </span>
            <input type="checkbox" role="switch" checked={autoJoin} onChange={(e) => setAutoJoin(e.target.checked)} className="peer sr-only" />
            <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink/20 transition peer-checked:bg-violet peer-focus-visible:ring-2 peer-focus-visible:ring-violet/40 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
          </label>
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-[13px] font-medium text-ink/75">Industry</legend>
            <div className="flex flex-wrap gap-2.5">
              {INDUSTRIES.map((i) => {
                const on = industry === i;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setIndustry(i)}
                    className={`flex h-11 items-center gap-1.5 rounded-full px-[18px] text-sm font-medium transition ${
                      on ? "bg-violet text-white shadow-[0_6px_16px_rgba(113,86,217,0.3)]" : "border border-white/90 bg-white/55 text-ink hover:border-violet/40"
                    }`}
                  >
                    {on && <Icon.Check size={14} />}
                    {i}
                  </button>
                );
              })}
            </div>
          </fieldset>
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

/* ---------- 5. Invite team ---------- */

/** Samples keep only the part before @, so they follow the company domain entered earlier. */
type Invitee = { email: string; role: "Employee" | "Finance" | "Admin"; name?: string; sample?: boolean };
const SAMPLE_INVITES: Invitee[] = [
  { email: "arjun", name: "Arjun Kumar", role: "Employee", sample: true },
  { email: "meera", name: "Meera Shah", role: "Finance", sample: true },
  { email: "rahul", name: "Rahul Joseph", role: "Admin", sample: true },
];
const AVATAR_BG = ["#f39a1a", "#1ea0e6", "#e2487f", "#2f9e57", "#7156d9"];

function nameFromEmail(email: string) {
  return email
    .split("@")[0]
    .split(/[._-]+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

export function InviteTeam() {
  const router = useRouter();
  const s = useSession();
  const [raw, setList] = useState<Invitee[]>(SAMPLE_INVITES);
  const list = raw.map((i) => (i.sample ? { ...i, email: `${i.email}@${s.domain || "acme.com"}` } : i));
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState(false);
  const slug = (s.company.split(" ")[0] || "acme").toLowerCase();
  const link = `subnex.app/join/${slug}-7Fq2`;
  const code = `${slug.slice(0, 4).toUpperCase().padEnd(4, "X")}-4821`;

  function add() {
    const emails = draft.split(/[\s,;]+/).filter(Boolean);
    if (!emails.length) return;
    const bad = emails.filter((e) => !EMAIL_RE.test(e));
    if (bad.length) {
      setErr(`Check ${bad.join(", ")}: that isn’t an email address`);
      return;
    }
    setErr("");
    setList((l) => [...l, ...emails.filter((e) => !list.some((x) => x.email === e)).map((email) => ({ email, role: "Employee" as const }))]);
    setDraft("");
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard blocked: still confirm so the person can copy by hand */
    }
    setCopied(text);
    setTimeout(() => setCopied(""), 1600);
  }

  function finish() {
    setBusy(true);
    saveSession({ signedIn: true });
    router.push("/dashboard");
  }

  const card = (
    <GlassCard label="READY TO INVITE">
      <div className="flex items-center gap-3">
        <Avatars list={[initials(s.name), ...list.slice(0, 3).map((i) => initials(i.name ?? nameFromEmail(i.email)))]} size={26} ring="#2a2a3a" />
        <span className="text-sm font-medium">
          {list.length} {list.length === 1 ? "person gets" : "people get"} an email invite
        </span>
      </div>
    </GlassCard>
  );

  return (
    <AuthShell sidebar={createSidebar(4, card, "You can always invite more people from Employees.")}>
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          finish();
        }}
      >
        <TopBar
          eyebrow="STEP 5 OF 5"
          right={
            <button type="button" onClick={finish} className="transition hover:text-violet">
              Skip for now
            </button>
          }
        />
        <Progress total={5} current={4} />
        <Heading title="Invite your team" sub={`They get an email invite and join ${s.company} straight away, with no approval needed.`} />
        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <div className="flex flex-col gap-2">
            <label htmlFor="invite" className="text-[13px] font-medium text-ink/75">
              Invite by email
            </label>
            <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-[14px] border-[1.5px] border-violet bg-white/96 py-2 pl-3 pr-2 shadow-[0_0_0_4px_rgba(113,86,217,0.14)]">
              {list.map((i) => (
                <span key={i.email} className="flex items-center gap-1.5 rounded-full bg-violet/12 py-1 pl-3 pr-1.5 text-[13px] text-violet">
                  {i.email}
                  <button type="button" aria-label={`Remove ${i.email}`} onClick={() => setList((l) => l.filter((_, k) => k !== list.indexOf(i)))} className="rounded-full p-0.5 hover:bg-violet/15">
                    <AuthIcon.X size={13} />
                  </button>
                </span>
              ))}
              <input
                id="invite"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    add();
                  }
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  setDraft((d) => d + " " + e.clipboardData.getData("text"));
                }}
                placeholder="Add more…"
                className="h-9 min-w-[140px] flex-1 bg-transparent text-base outline-none placeholder:text-ink/40 sm:text-sm"
              />
              <button type="button" onClick={add} className="h-10 rounded-[10px] bg-violet px-4 text-sm font-medium text-white transition hover:bg-[#6447d1]">
                Add
              </button>
            </div>
            {err ? (
              <p className="text-[13px] text-[#c03535]" role="alert">
                {err}
              </p>
            ) : (
              <p className="text-xs text-ink/60">Paste a list or separate emails with commas</p>
            )}
          </div>

          {list.length > 0 && (
            <ul className="flex flex-col rounded-[20px] border-2 border-white/90 bg-white/45 px-[18px]">
              {list.map((i, n) => (
                <li key={i.email} className="flex items-center gap-3 border-b border-ink/8 py-3 last:border-0">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white" style={{ background: AVATAR_BG[n % AVATAR_BG.length] }}>
                    {initials(i.name ?? nameFromEmail(i.email))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{i.name ?? nameFromEmail(i.email)}</span>
                    <span className="block truncate text-xs text-ink/55">{i.email}</span>
                  </span>
                  <select
                    aria-label={`Role for ${i.email}`}
                    value={i.role}
                    onChange={(e) => setList((l) => l.map((x, k) => (k === n ? { ...x, role: e.target.value as Invitee["role"] } : x)))}
                    className="h-9 rounded-lg border border-white/90 bg-white/80 px-2.5 text-[13px] font-medium text-ink outline-none focus:border-violet"
                  >
                    <option>Employee</option>
                    <option>Finance</option>
                    <option>Admin</option>
                  </select>
                  <button type="button" aria-label={`Remove ${i.email}`} onClick={() => setList((l) => l.filter((_, k) => k !== n))} className="p-1 text-ink/40 hover:text-ink">
                    <AuthIcon.X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            {[
              { icon: <AuthIcon.Link size={18} />, title: "Share invite link", text: "Anyone with this link joins as Employee.", value: link, mono: false },
              { icon: <AuthIcon.Key size={18} />, title: "Company join code", text: "People can enter this after they sign up.", value: code, mono: true },
            ].map((c) => (
              <div key={c.title} className="flex flex-col gap-3 rounded-[20px] border-2 border-white/90 bg-white/45 p-[18px]">
                <span className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-violet/12 text-violet">{c.icon}</span>
                  {c.title}
                </span>
                <span className="text-[13px] text-ink/60">{c.text}</span>
                <span className="flex h-11 items-center justify-between gap-2 rounded-xl bg-white/90 pl-3.5 pr-2">
                  <span className={`truncate text-ink ${c.mono ? "text-base font-semibold tracking-[0.18em]" : "text-[13px]"}`}>{c.value}</span>
                  <button type="button" onClick={() => copy(c.value)} className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-violet hover:bg-violet/10">
                    {copied === c.value ? <Icon.Check size={14} /> : <AuthIcon.Copy size={14} />}
                    {copied === c.value ? "Copied" : "Copy"}
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
        <Spacer />
        <Actions>
          <BackLink href="/create/setup" />
          <PrimaryButton busy={busy} disabled={list.length === 0}>
            {list.length ? `Send ${list.length} invite${list.length === 1 ? "" : "s"}` : "Add someone to invite"}
          </PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

