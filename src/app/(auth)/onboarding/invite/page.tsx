"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar, AvatarStack } from "@/components/brand";
import { CopyButton } from "@/components/CopyButton";
import { ADMIN_PANEL, ADMIN_STEPS, AuthShell, GlassCard, IconTile, Notice, Panel, StepList, TextLink } from "@/components/auth/ui";
import { supabase } from "@/lib/supabase/client";
import { friendlyError, isEmail, rememberStep } from "@/lib/flow";
import { useMe } from "@/lib/useMe";

type Role = "employee" | "manager" | "finance" | "admin";
const ROLE_LABEL: Record<Role, string> = { employee: "Employee", manager: "Team lead", finance: "Finance", admin: "Admin" };
type Person = { email: string; role: Role };
type Created = { email: string; token: string };

function nameFromEmail(e: string) {
  return e
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(" ");
}

export default function InviteTeamPage() {
  const router = useRouter();
  const { memberships } = useMe();
  const company = memberships?.find((m) => m.status === "active" && (m.role === "owner" || m.role === "admin"));
  const [codes, setCodes] = useState<{ join_code: string; invite_token: string } | null>(null);
  const [draft, setDraft] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created[] | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => rememberStep("/onboarding/invite"), []);
  useEffect(() => {
    if (memberships && !company) router.replace("/onboarding/join");
    if (!company) return;
    supabase()
      .from("companies")
      .select("join_code, invite_token")
      .eq("id", company.company_id)
      .single()
      .then(({ data }: { data: { join_code: string; invite_token: string } | null }) => setCodes(data));
  }, [memberships, company, router]);

  function addFrom(text: string) {
    const found = text.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const bad = found.filter((f) => !isEmail(f));
    const good = found.filter((f) => isEmail(f) && !people.some((p) => p.email === f));
    if (good.length) setPeople((p) => [...p, ...[...new Set(good)].map((email) => ({ email, role: "employee" as Role }))]);
    setDraft(bad.join(", "));
    setError(bad.length ? `${bad.join(", ")} ${bad.length === 1 ? "isn’t a valid email" : "aren’t valid emails"}.` : null);
  }

  async function send() {
    if (!company) return;
    if (draft.trim()) return addFrom(draft);
    if (people.length === 0) return router.push("/dashboard");
    setBusy(true);
    setError(null);
    const { data: me } = await supabase().auth.getUser();
    const rows = people.map((p) => ({
      company_id: company.company_id,
      email: p.email,
      full_name: nameFromEmail(p.email),
      role: p.role,
      invited_by: me.user?.id,
    }));
    const { data, error } = await supabase().from("invites").insert(rows).select("id, email, token");
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    const list = (data ?? []) as { id: string; email: string; token: string }[];
    await supabase().from("activity").insert({
      company_id: company.company_id,
      kind: "add",
      title: `${list.length} ${list.length === 1 ? "person" : "people"} invited`,
      detail: list.map((d) => d.email).join(", "),
    });
    const res = await fetch("/api/invites/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: list.map((d) => d.id) }),
    }).then((r) => r.json()).catch(() => ({ configured: false, sent: 0 }));
    setBusy(false);
    if (res.configured && res.sent === list.length) return router.push("/dashboard");
    setCreated(list.map((d) => ({ email: d.email, token: d.token })));
  }

  const link = codes ? `${origin}/invite/${codes.invite_token}` : "";
  const panel = (
    <Panel {...ADMIN_PANEL} footnote="You can always invite more people from Employees.">
      <GlassCard label="Ready to invite">
        <div className="flex items-center gap-3 text-[14px] text-ink/80">
          {people.length > 0 && <AvatarStack names={people.map((p) => nameFromEmail(p.email))} size={26} />}
          {people.length === 0 ? "Add teammates on the left" : `${people.length} ${people.length === 1 ? "person gets" : "people get"} an invite`}
        </div>
      </GlassCard>
      <StepList steps={ADMIN_STEPS} current={5} />
    </Panel>
  );

  if (created) {
    return (
      <AuthShell
        eyebrow="Step 5 of 5"
        progress={{ step: 5, total: 5 }}
        title="Invites are ready"
        subtitle="Email sending isn’t switched on yet, so share each person’s link yourself. Each link works once and expires in 7 days."
        primary={{ label: "Go to my dashboard", onClick: () => router.push("/dashboard") }}
        panel={panel}
      >
        <div className="flex flex-col divide-y divide-ink/8 rounded-[20px] border border-[#c8c4c4]/90 bg-white/45 px-5">
          {created.map((c) => (
            <div key={c.token} className="flex items-center gap-3 py-3.5">
              <Avatar name={nameFromEmail(c.email)} size={36} ring={false} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[14px] font-medium text-ink">{c.email}</span>
                <span className="truncate text-[12px] text-ink/55">{`${origin}/invite/${c.token}`}</span>
              </span>
              <CopyButton text={`${origin}/invite/${c.token}`} label="Copy link" />
            </div>
          ))}
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Step 5 of 5"
      progress={{ step: 5, total: 5 }}
      topRight={<TextLink href="/dashboard">Skip for now</TextLink>}
      title="Invite your team"
      subtitle={`They get an invite and join ${company?.company_name ?? "your company"} straight away, with no approval needed.`}
      footerLeft={
        <button type="button" onClick={() => router.push("/onboarding/setup")} className="flex items-center gap-1.5 text-[14px] font-medium text-ink/60 hover:text-ink">
          <Icon.ArrowLeft size={16} /> Back
        </button>
      }
      primary={{
        label: people.length ? `Send ${people.length} ${people.length === 1 ? "invite" : "invites"}` : "Go to my dashboard",
        onClick: send,
        loading: busy,
      }}
      panel={panel}
    >
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium text-ink/75">Invite by email</span>
        <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-[14px] border-[1.5px] border-violet bg-white/95 py-2 pl-2 pr-2 shadow-[0_0_0_4px_rgba(113,86,217,0.14)]">
          {people.map((p) => (
            <span key={p.email} className="flex items-center gap-1.5 rounded-full bg-violet/12 py-1 pl-3 pr-2 text-[13px] font-medium text-violet">
              {p.email}
              <button type="button" aria-label={`Remove ${p.email}`} onClick={() => setPeople(people.filter((x) => x.email !== p.email))}>
                <Icon.X size={13} />
              </button>
            </span>
          ))}
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addFrom(draft);
              }
              if (e.key === "Backspace" && !draft && people.length) setPeople(people.slice(0, -1));
            }}
            onPaste={(e) => {
              e.preventDefault();
              addFrom(draft + " " + e.clipboardData.getData("text"));
            }}
            placeholder={people.length ? "Add more…" : "name@company.com"}
            aria-label="Email address to invite"
            className="min-w-[140px] flex-1 bg-transparent px-2 text-[14px] outline-none placeholder:text-ink/40"
          />
          <button type="button" onClick={() => addFrom(draft)} className="rounded-[10px] bg-violet px-4 py-2 text-[13px] font-bold text-white">
            Add
          </button>
        </div>
        <span className="text-[12px] text-ink/55">Paste a list or separate emails with commas</span>
      </div>

      {people.length > 0 && (
        <div className="flex flex-col divide-y divide-ink/8 rounded-[20px] border border-[#c8c4c4]/90 bg-white/45 px-5">
          {people.map((p) => (
            <div key={p.email} className="flex items-center gap-3 py-3">
              <Avatar name={nameFromEmail(p.email)} size={36} ring={false} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[14px] font-medium text-ink">{nameFromEmail(p.email)}</span>
                <span className="truncate text-[12px] text-ink/55">{p.email}</span>
              </span>
              <select
                value={p.role}
                onChange={(e) => setPeople(people.map((x) => (x.email === p.email ? { ...x, role: e.target.value as Role } : x)))}
                aria-label={`Role for ${p.email}`}
                className="rounded-[10px] border border-white bg-white px-3 py-2 text-[13px] font-medium text-ink outline-none"
              >
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
              <button type="button" aria-label={`Remove ${p.email}`} onClick={() => setPeople(people.filter((x) => x.email !== p.email))} className="text-ink/45 hover:text-ink">
                <Icon.X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-[20px] border border-[#c8c4c4]/90 bg-white/45 p-5">
          <span className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
            <IconTile size={30}>
              <Icon.Link size={15} />
            </IconTile>
            Share invite link
          </span>
          <span className="text-[13px] text-ink/60">Anyone with this link joins as Employee.</span>
          <span className="flex items-center gap-2 rounded-[12px] bg-white px-3.5 py-2.5">
            <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{link.replace(/^https?:\/\//, "") || "…"}</span>
            {link && <CopyButton text={link} />}
          </span>
        </div>
        <div className="flex flex-col gap-3 rounded-[20px] border border-[#c8c4c4]/90 bg-white/45 p-5">
          <span className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
            <IconTile size={30}>
              <Icon.Key size={15} />
            </IconTile>
            Company join code
          </span>
          <span className="text-[13px] text-ink/60">People can enter this after they sign up.</span>
          <span className="flex items-center gap-2 rounded-[12px] bg-white px-3.5 py-2.5">
            <span className="flex-1 text-[15px] font-semibold tracking-[0.2em] text-ink">{codes?.join_code ?? "…"}</span>
            {codes && <CopyButton text={codes.join_code} />}
          </span>
        </div>
      </div>
    </AuthShell>
  );
}
