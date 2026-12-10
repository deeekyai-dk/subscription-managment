"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthIcon, Icon } from "@/components/icons";
import { DEMO_COMPANY, EMAIL_RE, saveSession } from "@/lib/auth";
import { saveAnswers, DEFAULT_ANSWERS, type RoleId } from "@/lib/onboarding";
import { joinSidebar, JOIN_STEPS, useSession } from "./CreateFlow";
import {
  Actions,
  Avatars,
  AuthShell,
  BackLink,
  CodeInput,
  CompanyMark,
  Field,
  Heading,
  InfoCard,
  PasswordField,
  Pill,
  PrimaryButton,
  Progress,
  Radio,
  SecondaryButton,
  SidebarCompany,
  SocialButtons,
  Spacer,
  TextLink,
  TopBar,
} from "./ui";

const C = DEMO_COMPANY;

function CompanyRow({ trailing, sub }: { trailing?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-[18px] border-2 border-violet bg-white/92 px-[18px] py-3.5 shadow-[0_8px_24px_rgba(113,86,217,0.18)]">
      <CompanyMark size={44} />
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-semibold text-ink">{C.name}</p>
        <p className="text-[13px] text-ink/55">
          {C.domain} · {C.members} members
        </p>
        {sub}
      </div>
      {trailing}
    </div>
  );
}

/* ---------- Accept invite link ---------- */

export function AcceptInvite() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pw, setPw] = useState("");
  const [tried, setTried] = useState(false);
  const email = "arjun@acme.com";
  const errs = { name: name.trim().length < 2 ? "Enter your full name" : "", pw: pw.length < 8 ? "Use at least 8 characters" : "" };

  function join() {
    saveSession({ name: name.trim() || "Arjun Kumar", email, company: C.name, domain: C.domain });
    router.push("/join/role");
  }

  return (
    <AuthShell
      sidebar={{
        title: `You’re invited to ${C.name}`,
        text: "Accept the invite to see the tools you use and request new ones.",
        card: <SidebarCompany name={C.name} domain={C.domain} members={C.members} status={<><AuthIcon.Mail size={14} /> Invited by Priya Nair</>} />,
        steps: { labels: ["Accept invite", "Your role"], current: 0 },
        footer: "Invites expire after 7 days. Ask your admin for a new one if yours has.",
      }}
    >
      <form
        noValidate
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!errs.name && !errs.pw) join();
        }}
      >
        <TopBar
          eyebrow="YOU’RE INVITED"
          right={
            <>
              Not Arjun? <TextLink href="/">Sign in</TextLink>
            </>
          }
        />
        <Heading title={`Join ${C.name} on Subnex`} sub="Priya Nair (IT Admin) invited you. Set up your account to accept." />
        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <CompanyRow
            trailing={
              <div className="hidden flex-col items-end gap-2 sm:flex">
                <Avatars size={26} />
                <Pill>Joining as Employee</Pill>
              </div>
            }
          />
          <SocialButtons label="or set a password" onPick={join} />
          <Field
            label="Work email"
            name="email"
            value={email}
            readOnly
            icon={<AuthIcon.Mail size={17} />}
            trailing={
              <span className="flex shrink-0 items-center gap-1 text-xs text-ink/50">
                <AuthIcon.Lock size={13} /> From your invite
              </span>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="name" autoComplete="name" placeholder="Arjun Kumar" value={name} onChange={(e) => setName(e.target.value)} error={tried ? errs.name : ""} />
            <PasswordField label="Create password" name="password" autoComplete="new-password" placeholder="At least 8 characters" value={pw} onChange={(e) => setPw(e.target.value)} error={tried ? errs.pw : ""} />
          </div>
        </div>
        <Spacer />
        <Actions>
          <span className="flex items-center gap-2 text-sm text-ink/70">
            <Icon.Shield size={16} className="text-[#23804a]" />
            Invited people skip admin approval
          </span>
          <PrimaryButton>Accept &amp; join</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

/* ---------- Company found by email domain ---------- */

export function CompanyFound() {
  const router = useRouter();
  const s = useSession();
  const [pick, setPick] = useState<"request" | "code" | "create">("request");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    saveSession({ company: C.name, domain: C.domain });
    router.push(pick === "request" ? "/join/waiting" : pick === "code" ? "/join/code" : "/create/company");
  }

  const options = [
    { id: "code" as const, icon: <AuthIcon.Key size={20} />, title: "Join with a company code instead", text: "Use the code your IT admin shared to join straight away." },
    { id: "create" as const, icon: <AuthIcon.Building size={20} />, title: "Create a new company", text: "For when your company isn’t on Subnex yet." },
  ];

  return (
    <AuthShell
      sidebar={joinSidebar(2, <SidebarCompany name={C.name} domain={C.domain} members={C.members} status={<><Icon.Check size={14} /> Matched by your email domain</>} />, s.email)}
    >
      <form onSubmit={submit} className="contents">
        <TopBar eyebrow="STEP 3 OF 4" right={<BackLink href="/join/verify" />} />
        <Progress total={4} current={2} />
        <Heading title="We found your company" sub={`${s.email} matches a company that already uses Subnex.`} />
        <div className="animate-rise flex flex-col gap-3.5" style={{ animationDelay: "60ms" }} role="radiogroup" aria-label="How do you want to join?">
          <button type="button" role="radio" aria-checked={pick === "request"} onClick={() => setPick("request")} className="text-left">
            <div
              className={`flex items-center gap-4 rounded-[18px] border-2 px-[18px] py-3.5 transition ${
                pick === "request" ? "border-violet bg-white/92 shadow-[0_8px_24px_rgba(113,86,217,0.18)]" : "border-white/90 bg-white/45 hover:border-violet/40"
              }`}
            >
              <CompanyMark size={44} />
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-semibold text-ink">{C.name}</p>
                <p className="text-[13px] text-ink/55">
                  {C.domain} · {C.members} members
                </p>
                <p className="mt-1.5 flex items-center gap-2 text-xs text-ink/60">
                  <Avatars list={["PN", "RJ", "MS"]} size={20} /> Priya and 2 other admins
                </p>
              </div>
              <Radio on={pick === "request"} />
            </div>
          </button>
          {options.map((o) => (
            <InfoCard key={o.id} icon={o.icon} title={o.title} text={o.text} selected={pick === o.id} onClick={() => setPick(o.id)} trailing={<Radio on={pick === o.id} />} />
          ))}
          <p className="flex items-center gap-2.5 rounded-xl bg-violet/8 px-4 py-3 text-[13px] text-ink/70">
            <Icon.Shield size={16} className="text-violet" />
            An admin approves new members before they can see any company data.
          </p>
        </div>
        <Spacer />
        <Actions>
          <span />
          <PrimaryButton>{pick === "request" ? "Request to join" : pick === "code" ? "Enter a code" : "Create a company"}</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

/* ---------- Waiting for admin approval ---------- */

export function Waiting() {
  const router = useRouter();
  const s = useSession();
  const [checking, setChecking] = useState(false);
  const [approved, setApproved] = useState(false);

  function check() {
    setChecking(true);
    // Demo: the admin approves on the first check.
    setTimeout(() => {
      setChecking(false);
      setApproved(true);
    }, 900);
  }

  const rows = [
    { title: "Account created", sub: s.email, state: "done" },
    { title: "Email verified", sub: "Today", state: "done" },
    { title: "Admin approval", sub: "Sent to Priya Nair, Rahul Joseph and 1 more admin", state: approved ? "done" : "pending" },
    { title: "Choose your role", sub: approved ? "Ready when you are" : "Unlocks once you’re approved", state: approved ? "next" : "locked" },
  ];

  return (
    <AuthShell
      sidebar={joinSidebar(
        2,
        <SidebarCompany
          name={C.name}
          domain={C.domain}
          members={C.members}
          status={approved ? <><Icon.Check size={14} /> Approved by Priya Nair</> : <><AuthIcon.Clock size={14} /> Request sent 2 min ago</>}
        />,
        s.email,
      )}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          if (approved) router.push("/join/role");
          else check();
        }}
      >
        <TopBar
          eyebrow="STEP 3 OF 4"
          right={
            <TextLink href="/" onClick={undefined}>
              Sign out
            </TextLink>
          }
        />
        <Progress total={4} current={2} />
        <Heading
          title={approved ? "You’re approved" : "Waiting for admin approval"}
          sub={approved ? `Priya Nair let you into ${C.name}. Pick your role to finish.` : `We’ve asked ${C.name}’s admins to let you in. This usually takes less than a day.`}
        />
        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <ol className="flex flex-col rounded-[18px] border-2 border-white/90 bg-white/45 px-[18px]" aria-live="polite">
            {rows.map((r, i) => (
              <li key={r.title} className="flex items-center gap-3.5 border-b border-ink/8 py-3.5 last:border-0">
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm ${
                    r.state === "done" ? "bg-[#2f9e57]/15 text-[#23804a]" : r.state === "pending" ? "bg-violet/15 text-violet" : r.state === "next" ? "bg-violet text-white" : "border-[1.5px] border-ink/25 text-ink/50"
                  }`}
                >
                  {r.state === "done" ? <Icon.Check size={15} /> : r.state === "pending" ? <AuthIcon.Clock size={16} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-medium ${r.state === "locked" ? "text-ink/55" : "text-ink"}`}>{r.title}</span>
                  <span className="block truncate text-xs text-ink/55">{r.sub}</span>
                </span>
                {r.state === "done" && <Pill tone="green">Done</Pill>}
                {r.state === "pending" && <Pill>{checking ? "Checking…" : "Pending"}</Pill>}
              </li>
            ))}
          </ol>
          {!approved && (
            <InfoCard
              icon={<AuthIcon.Key size={20} />}
              title="Have a company code?"
              text="Enter it to join straight away without waiting."
              trailing={<SecondaryButton onClick={() => router.push("/join/code")}>Enter code</SecondaryButton>}
            />
          )}
          <p className="flex items-center gap-2 text-[13px] text-ink/60">
            <AuthIcon.Mail size={15} />
            We’ll email {s.email} as soon as you’re approved.
          </p>
        </div>
        <Spacer />
        <Actions>
          <TextLink href="/join/company">Cancel request</TextLink>
          <PrimaryButton busy={checking}>{approved ? "Choose your role" : "Check status"}</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

/* ---------- Join with company code ---------- */

export function JoinCode() {
  const router = useRouter();
  const s = useSession();
  const [code, setCode] = useState("");
  const complete = code.length === 8;
  const matches = complete && code === C.code;
  const signedUp = EMAIL_RE.test(s.email) && s.email !== "priya@acme.com";

  return (
    <AuthShell
      sidebar={joinSidebar(
        2,
        <SidebarCompany
          name={C.name}
          domain={C.domain}
          members={C.members}
          status={matches ? <><AuthIcon.Key size={14} /> Code ACME-4821 matches</> : <><AuthIcon.Key size={14} /> Waiting for your code</>}
        />,
        signedUp ? s.email : "you@company.com",
      )}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          if (!matches) return;
          saveSession({ company: C.name, domain: C.domain });
          router.push("/join/role");
        }}
      >
        <TopBar eyebrow="STEP 3 OF 4" right={<BackLink href="/join/company" />} />
        <Progress total={4} current={2} />
        <Heading title="Enter your company code" sub="Ask your IT admin for it. Admins find it in Settings under Team." />
        <div className="animate-rise flex flex-col gap-5" style={{ animationDelay: "60ms" }}>
          <CodeInput length={8} groups={[4]} numeric={false} value={code} onChange={setCode} label="Company code" invalid={complete && !matches} />
          {matches ? (
            <CompanyRow
              trailing={
                <Pill tone="green">
                  <Icon.Check size={12} /> Code matches
                </Pill>
              }
            />
          ) : complete ? (
            <p className="text-[13px] text-[#c03535]" role="alert">
              That code doesn’t match a company. Check it with your IT admin.
            </p>
          ) : (
            <p className="text-xs text-ink/50">Demo code: ACME-4821</p>
          )}
          <p className="flex items-center gap-2 text-[13px] text-ink/60">
            <Icon.Shield size={15} className="text-[#23804a]" />
            Joining with a code skips the approval step.
          </p>
        </div>
        <Spacer />
        <Actions>
          <span className="text-sm text-ink/60">
            No code? <TextLink href="/join/waiting">Request to join instead</TextLink>
          </span>
          <PrimaryButton disabled={!matches}>Join {C.name}</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}

/* ---------- Your role ---------- */

const MEMBER_ROLES: { id: string; title: string; text: string; icon: React.ReactNode; maps: RoleId; note?: string }[] = [
  { id: "employee", title: "Employee", text: "See your tools and request access", icon: <Icon.Users size={20} />, maps: "employee" },
  { id: "lead", title: "Team lead / Manager", text: "Approve requests and see your team’s tools", icon: <Icon.Briefcase size={20} />, maps: "ops" },
  { id: "finance", title: "Finance / Accounts", text: "Track spend, invoices and payments", icon: <Icon.Cash size={20} />, maps: "finance" },
  { id: "admin", title: "IT / Admin", text: "Manage tools, licences and people", icon: <Icon.Shield size={20} />, maps: "admin", note: "Needs admin approval" },
];

export function YourRole() {
  const router = useRouter();
  const s = useSession();
  const [role, setRole] = useState("employee");
  const [busy, setBusy] = useState(false);

  function finish(skip = false) {
    setBusy(true);
    const r = MEMBER_ROLES.find((m) => m.id === (skip ? "employee" : role))!;
    saveSession({ memberRole: r.id, signedIn: true });
    saveAnswers({ ...DEFAULT_ANSWERS, role: r.maps });
    router.push("/dashboard");
  }

  const short = C.name.replace(/ Inc$/, "");

  return (
    <AuthShell
      sidebar={{
        title: `You’re in! Welcome to ${short}`,
        text: "Pick your role and we’ll set up your dashboard around it.",
        card: <SidebarCompany name={C.name} domain={C.domain} members={C.members} status={<><Icon.Check size={14} /> You joined today</>} />,
        steps: { labels: JOIN_STEPS, current: 3 },
        footer: "You can change this later in Settings.",
      }}
    >
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          finish();
        }}
      >
        <TopBar
          eyebrow="STEP 4 OF 4"
          right={
            <button type="button" onClick={() => finish(true)} className="transition hover:text-violet">
              Skip for now
            </button>
          }
        />
        <Progress total={4} current={3} />
        <Heading title={`What’s your role at ${short}?`} sub={`This sets what you see first${s.name ? `, ${s.name.split(" ")[0]}` : ""}. Your admin can change it later.`} />
        <div className="animate-rise flex flex-col gap-3.5" style={{ animationDelay: "60ms" }} role="radiogroup" aria-label="Your role">
          {MEMBER_ROLES.map((m) => (
            <InfoCard
              key={m.id}
              icon={m.icon}
              title={m.title}
              text={m.text}
              selected={role === m.id}
              onClick={() => setRole(m.id)}
              trailing={
                <span className="flex items-center gap-3">
                  {m.note && <Pill tone="amber">{m.note}</Pill>}
                  <Radio on={role === m.id} />
                </span>
              }
            />
          ))}
        </div>
        <Spacer />
        <Actions>
          <span />
          <PrimaryButton busy={busy}>Go to my dashboard</PrimaryButton>
        </Actions>
      </form>
    </AuthShell>
  );
}
