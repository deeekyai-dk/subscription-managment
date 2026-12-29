"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/brand";
import { CopyButton } from "@/components/CopyButton";
import { Button, Card, CardHeader, Input, Modal, PageHeader, Select, StatusPill, Toast } from "@/components/app/ui";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { callbackUrl, emailDomain, isEmail } from "@/lib/flow";
import { fmtDate, timeAgo, type Member } from "@/lib/data";
import { useTheme, type ThemeChoice } from "@/lib/theme";

type Section = "company" | "members" | "notifications" | "appearance" | "data" | "security";
const SECTIONS: { id: Section; label: string; icon: keyof typeof Icon }[] = [
  { id: "company", label: "Company profile", icon: "Building" },
  { id: "members", label: "Members & roles", icon: "Users" },
  { id: "notifications", label: "Notifications", icon: "Bell" },
  { id: "appearance", label: "Appearance", icon: "Sun" },
  { id: "data", label: "Workspace data", icon: "Box" },
  { id: "security", label: "Security", icon: "Lock" },
];
const INDUSTRIES = ["Software & tech", "Finance", "Healthcare", "Retail", "Manufacturing", "Education", "Other"];
const ROLE_OPTIONS: { value: Member["role"]; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "finance", label: "Finance" },
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Employee" },
];
type Notif = { renewals: boolean; idle: boolean; failed: boolean; requests: boolean };
const DEFAULT_NOTIF: Notif = { renewals: true, idle: true, failed: true, requests: true };

export default function SettingsPage() {
  const { data, me, isAdmin, reload, log } = useWorkspace();
  const [section, setSection] = useState<Section>("company");
  const [toast, setToast] = useState<string | null>(null);
  const c = data.company;

  // Company form (saved with the header button)
  const [name, setName] = useState(c.name);
  const [domain, setDomain] = useState(c.domain ?? "");
  const [industry, setIndustry] = useState(c.industry ?? "Software & tech");
  const [autoJoin, setAutoJoin] = useState(c.auto_join);
  const [saving, setSaving] = useState(false);
  const reset = () => {
    setName(c.name);
    setDomain(c.domain ?? "");
    setIndustry(c.industry ?? "Software & tech");
    setAutoJoin(c.auto_join);
  };
  useEffect(reset, [c]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = name !== c.name || domain !== (c.domain ?? "") || industry !== (c.industry ?? "Software & tech") || autoJoin !== c.auto_join;
  const myDomain = emailDomain(me.email);
  const verified = !!domain && domain.toLowerCase() === myDomain;

  async function saveCompany() {
    if (name.trim().length < 2) return setToast("Enter the company name.");
    const d = domain.trim().toLowerCase().replace(/^@/, "") || null;
    if (d && d !== myDomain && autoJoin) return setToast(`Auto-join only works for your own email domain (${myDomain}).`);
    setSaving(true);
    const { error } = await supabase().from("companies").update({ name: name.trim(), domain: d, industry, auto_join: d ? autoJoin : false }).eq("id", c.id);
    setSaving(false);
    if (error) return setToast(error.message.includes("duplicate") ? "Another workspace already uses this domain." : error.message);
    await log("info", "Company profile updated", name.trim());
    await reload();
    setToast("Changes saved");
  }

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle={isAdmin ? "Manage your company, people, alerts and workspace data." : "Your workspace settings. Only admins can change them."}
        actions={
          section === "company" &&
          isAdmin && (
            <>
              <Button variant="secondary" onClick={reset} disabled={!dirty}>
                Cancel
              </Button>
              <Button onClick={saveCompany} disabled={!dirty || saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <nav className={`flex gap-1 overflow-x-auto rounded-[20px] border border-white/85 bg-white/55 p-3 lg:flex-col`} aria-label="Settings sections">
          {SECTIONS.map((s) => {
            const Ico = Icon[s.icon] as (p: { size?: number }) => React.ReactElement;
            return (
              <button
                key={s.id}
                type="button"
                aria-current={section === s.id ? "page" : undefined}
                onClick={() => setSection(s.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-[12px] px-3.5 py-2.5 text-left text-[14px] transition ${section === s.id ? "bg-violet/12 font-semibold text-ink" : "text-ink-2 hover:bg-white/60"}`}
              >
                <Ico size={18} />
                {s.label}
              </button>
            );
          })}
          <div className="mt-auto hidden rounded-[16px] p-4 text-white lg:block" style={{ background: "linear-gradient(135deg,#7156D9,#A68AF8)" }}>
            <p className="text-[15px] font-semibold">Free during beta</p>
            <p className="mt-1 text-[12px] text-white/85">
              {data.employees.filter((e) => e.status !== "left").length} people · {data.subscriptions.filter((s) => s.status !== "cancelled").length} tools tracked
            </p>
            <p className="mt-2 text-[12px] text-white/85">Please use test data, not real card numbers or secrets.</p>
            <a href="/privacy" target="_blank" className="mt-1 inline-block text-[12px] font-semibold underline">
              Privacy note
            </a>
          </div>
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          {section === "company" && (
            <>
              <Card>
                <CardHeader icon={<Icon.Building size={20} />} title="Company profile" subtitle="Shown to your team and on reports" />
                <div className="flex items-center gap-4">
                  <span className="flex size-16 items-center justify-center rounded-[16px] text-[26px] font-bold text-white" style={{ background: "linear-gradient(135deg,#7156D9,#A68AF8)" }}>
                    {(name || "?")[0].toUpperCase()}
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold text-ink">{name || "Your company"}</span>
                    <span className="block text-[12px] text-muted">Workspace created {fmtDate(c.created_at.slice(0, 10))}</span>
                  </span>
                </div>
                <fieldset disabled={!isAdmin} className="grid gap-4 sm:grid-cols-2">
                  <Input label="Company name" value={name} onChange={(e) => setName(e.target.value)} />
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-ink-2">Work domain</span>
                    <span className="relative">
                      <input
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        placeholder="company.com"
                        className="h-11 w-full rounded-[12px] border border-white bg-white/85 px-3.5 pr-24 text-[14px] text-ink outline-none focus:border-violet"
                      />
                      {domain && (
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
                          <StatusPill tone={verified ? "green" : "gray"}>{verified ? "Verified" : "Not verified"}</StatusPill>
                        </span>
                      )}
                    </span>
                    {domain && !verified && <span className="text-[12px] text-muted">Verified when it matches your sign-in email ({myDomain}).</span>}
                  </label>
                  <Select label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value)} options={INDUSTRIES} />
                  <div className="grid grid-cols-2 gap-4">
                    <Select label="Currency" value="INR" onChange={() => {}} options={[{ value: "INR", label: "INR · ₹" }]} />
                    <Select label="Financial year starts" value="4" onChange={() => {}} options={[{ value: "4", label: "April" }]} />
                  </div>
                  <label className="flex items-center justify-between gap-4 rounded-[14px] bg-white/60 px-4 py-3 sm:col-span-2">
                    <span>
                      <span className="block text-[15px] font-semibold text-ink">Auto-join with work email</span>
                      <span className="block text-[12px] text-muted">{domain ? `Anyone with an @${domain} email can join without approval` : "Add your work domain first"}</span>
                    </span>
                    <Switch on={autoJoin && !!domain} onChange={() => setAutoJoin(!autoJoin)} disabled={!isAdmin || !domain} label="Auto-join with work email" />
                  </label>
                </fieldset>
              </Card>
              <Card>
                <CardHeader icon={<Icon.Link size={20} />} color="teal" title="Integrations" subtitle="Sync people and bills automatically" />
                {[
                  ["google", "Google Workspace", "Users, sign-in and last-used dates"],
                  ["microsoft", "Microsoft Entra", "Users, sign-in and last-used dates"],
                  ["slack", "Slack", "Alerts in a channel"],
                  ["razorpay", "Razorpay", "Card spend sync"],
                ].map(([v, n, t]) => (
                  <div key={n} className="flex items-center gap-3 rounded-[14px] border border-white bg-white/70 px-3.5 py-3">
                    <VendorMark vendor={v} name={n} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-semibold text-ink">{n}</span>
                      <span className="block text-[12px] text-muted">{t}</span>
                    </span>
                    <StatusPill tone="gray">Coming soon</StatusPill>
                  </div>
                ))}
                <p className="text-[12px] text-muted">Until then, import people and subscriptions as CSV from the Employees and Subscriptions pages.</p>
              </Card>
            </>
          )}

          {section === "members" && <MembersSection onToast={setToast} />}
          {section === "notifications" && <NotificationsSection onToast={setToast} />}
          {section === "appearance" && <AppearanceSection />}
          {section === "data" && <DataSection onToast={setToast} />}
          {section === "security" && <SecuritySection onToast={setToast} />}
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function MembersSection({ onToast }: { onToast: (m: string) => void }) {
  const { data, me, isAdmin, membership, reload, log } = useWorkspace();
  const [busy, setBusy] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [remove, setRemove] = useState<Member | null>(null);
  const c = data.company;
  const active = data.members.filter((m) => m.status === "active").sort((a, b) => (a.role === "owner" ? -1 : b.role === "owner" ? 1 : (a.full_name ?? "").localeCompare(b.full_name ?? "")));
  const pending = data.members.filter((m) => m.status === "pending");
  const invites = data.invites.filter((i) => !i.accepted_at && new Date(i.expires_at) > new Date());
  const origin = typeof window === "undefined" ? "" : location.origin;
  const sb = supabase();

  async function setRole(m: Member, role: string) {
    setBusy(m.user_id);
    const { error } = await sb.from("members").update({ role, requested_role: null }).eq("company_id", membership.company_id).eq("user_id", m.user_id);
    setBusy(null);
    if (error) return onToast(error.message);
    await log("info", "Role changed", `${m.full_name ?? m.email} → ${role}`);
    await reload();
    onToast("Role updated");
  }

  async function approve(m: Member, ok: boolean) {
    setBusy(m.user_id);
    const { error } = await sb.rpc("approve_member", { p_company: membership.company_id, p_user: m.user_id, p_approve: ok });
    setBusy(null);
    if (error) return onToast(error.message);
    await reload();
    onToast(ok ? `${m.full_name ?? m.email} approved` : "Request declined");
  }

  async function doRemove() {
    if (!remove) return;
    const { error } = await sb.from("members").delete().eq("company_id", membership.company_id).eq("user_id", remove.user_id);
    if (error) return onToast(error.message);
    await log("remove", "Member removed", remove.full_name ?? remove.email ?? "");
    await reload();
    setRemove(null);
    onToast("Removed from the workspace");
  }

  async function revoke(id: string) {
    setBusy(id);
    const { error } = await sb.from("invites").delete().eq("id", id);
    setBusy(null);
    if (error) return onToast(error.message);
    await reload();
    onToast("Invite cancelled");
  }

  async function newCode() {
    const prefix = (c.name.replace(/[^A-Za-z]/g, "") + "TEAM").slice(0, 4).toUpperCase();
    for (let i = 0; i < 5; i++) {
      const code = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
      const { error } = await sb.from("companies").update({ join_code: code }).eq("id", c.id);
      if (!error) {
        await log("info", "Join code changed", "The old code no longer works");
        await reload();
        return onToast(`New code ${code}. The old one no longer works.`);
      }
      if (!error.message.includes("duplicate")) return onToast(error.message);
    }
  }

  async function newLink() {
    const token = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await sb.from("companies").update({ invite_token: token }).eq("id", c.id);
    if (error) return onToast(error.message);
    await log("info", "Invite link reset", "The old link no longer works");
    await reload();
    onToast("New invite link. The old one no longer works.");
  }

  return (
    <>
      <Card>
        <CardHeader
          icon={<Icon.Users size={20} />}
          title="Members & roles"
          subtitle={`${active.length} ${active.length === 1 ? "person" : "people"} can sign in to ${c.name}`}
          action={
            isAdmin ? (
              <Button icon={<Icon.UserPlus size={16} />} className="!h-9 !text-[13px]" onClick={() => setInviteOpen(true)}>
                Invite
              </Button>
            ) : undefined
          }
        />
        <ul className="flex flex-col divide-y divide-ink/6 rounded-[14px] bg-white/70">
          {active.map((m) => {
            const self = m.user_id === me.id;
            const locked = !isAdmin || self || m.role === "owner";
            return (
              <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Avatar name={m.full_name ?? m.email ?? "?"} size={34} ring={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-ink">
                    {m.full_name ?? m.email} {self && <span className="font-normal text-muted">(you)</span>}
                  </span>
                  <span className="block truncate text-[12px] text-muted">
                    {m.email} · joined {timeAgo(m.created_at)}
                    {m.requested_role && m.requested_role !== m.role ? ` · asked to be ${m.requested_role}` : ""}
                  </span>
                </span>
                {locked ? (
                  <StatusPill tone={m.role === "owner" || m.role === "admin" ? "violet" : "gray"}>{m.role[0].toUpperCase() + m.role.slice(1)}</StatusPill>
                ) : (
                  <Select aria-label={`Role for ${m.full_name ?? m.email}`} value={m.role} disabled={busy === m.user_id} onChange={(e) => setRole(m, e.target.value)} options={ROLE_OPTIONS} className="!h-9 !text-[13px]" />
                )}
                {!locked && (
                  <button type="button" aria-label={`Remove ${m.full_name ?? m.email}`} onClick={() => setRemove(m)} className="rounded-md p-1.5 text-ink/40 hover:bg-ink/5 hover:text-[#DB334D]">
                    <Icon.Trash size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {isAdmin && pending.length > 0 && (
        <Card>
          <CardHeader icon={<Icon.Clock size={20} />} color="orange" title="Waiting for approval" subtitle="Asked to join your workspace" />
          {pending.map((m) => (
            <div key={m.user_id} className="flex flex-wrap items-center gap-3 rounded-[14px] bg-white/70 px-4 py-3">
              <Avatar name={m.full_name ?? m.email ?? "?"} size={34} ring={false} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-ink">{m.full_name ?? m.email}</span>
                <span className="block truncate text-[12px] text-muted">
                  {m.email} · {timeAgo(m.created_at)}
                </span>
              </span>
              <Button className="!h-8 !px-3 !text-[13px]" disabled={busy === m.user_id} onClick={() => approve(m, true)}>
                Approve
              </Button>
              <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" disabled={busy === m.user_id} onClick={() => approve(m, false)}>
                Decline
              </Button>
            </div>
          ))}
        </Card>
      )}

      {isAdmin && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader icon={<Icon.Key size={20} />} color="teal" title="Join code" subtitle="Teammates enter it after signing up" />
            <div className="flex items-center gap-3 rounded-[14px] bg-white/80 px-4 py-3">
              <span className="flex-1 text-[18px] font-semibold tracking-[0.2em] text-ink">{data.company.join_code}</span>
              <CopyButton text={data.company.join_code} />
            </div>
            <button type="button" onClick={newCode} className="w-fit text-[13px] font-medium text-ink-2 hover:text-ink hover:underline">
              Make a new code
            </button>
          </Card>
          <Card>
            <CardHeader icon={<Icon.Link size={20} />} color="blue" title="Invite link" subtitle="Anyone with the link can ask to join" />
            <div className="flex items-center gap-3 rounded-[14px] bg-white/80 px-4 py-3">
              <span className="flex-1 truncate text-[14px] text-ink">
                {origin}/invite/{data.company.invite_token}
              </span>
              <CopyButton text={`${origin}/invite/${data.company.invite_token}`} />
            </div>
            <button type="button" onClick={newLink} className="w-fit text-[13px] font-medium text-ink-2 hover:text-ink hover:underline">
              Reset link
            </button>
          </Card>
        </div>
      )}

      {isAdmin && invites.length > 0 && (
        <Card>
          <CardHeader icon={<Icon.Mail size={20} />} color="coral" title="Pending invites" subtitle="Not accepted yet" />
          {invites.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-3 rounded-[14px] bg-white/70 px-4 py-3">
              <Icon.Mail size={18} className="text-muted" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-ink">{i.email}</span>
                <span className="block text-[12px] text-muted">
                  {i.role} · expires {fmtDate(i.expires_at.slice(0, 10), { month: "short", day: "numeric" })}
                </span>
              </span>
              <CopyButton text={`${origin}/invite/${i.token}`} label="Copy link" />
              <button type="button" disabled={busy === i.id} onClick={() => revoke(i.id)} className="text-[13px] font-medium text-[#DB334D] hover:underline">
                Cancel
              </button>
            </div>
          ))}
        </Card>
      )}

      {inviteOpen && <InviteModal onClose={() => setInviteOpen(false)} onToast={onToast} />}
      {remove && (
        <Modal
          open
          onClose={() => setRemove(null)}
          title={`Remove ${remove.full_name ?? remove.email}?`}
          subtitle="They lose access to this workspace. Their employee record and seats stay."
          footer={
            <>
              <Button variant="secondary" onClick={() => setRemove(null)}>
                Keep
              </Button>
              <Button variant="danger" onClick={doRemove}>
                Remove
              </Button>
            </>
          }
        >
          <p className="text-[14px] text-ink-2">You can invite them again any time.</p>
        </Modal>
      )}
    </>
  );
}

function InviteModal({ onClose, onToast }: { onClose: () => void; onToast: (m: string) => void }) {
  const { data, me, membership, reload, log } = useWorkspace();
  const [text, setText] = useState("");
  const [role, setRole] = useState<Member["role"]>("employee");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [links, setLinks] = useState<{ email: string; token: string }[] | null>(null);
  const origin = typeof window === "undefined" ? "" : location.origin;

  async function send() {
    const emails = [...new Set(text.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean))];
    const bad = emails.filter((e) => !isEmail(e));
    if (!emails.length) return setError("Add at least one email.");
    if (bad.length) return setError(`${bad.join(", ")} ${bad.length === 1 ? "isn’t a valid email" : "aren’t valid emails"}.`);
    const taken = emails.filter((e) => data.members.some((m) => m.email?.toLowerCase() === e));
    if (taken.length) return setError(`${taken.join(", ")} already ${taken.length === 1 ? "has" : "have"} access.`);
    setBusy(true);
    setError(null);
    const rows = emails.map((email) => ({ company_id: membership.company_id, email, full_name: email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()), role, invited_by: me.id }));
    const { data: made, error } = await supabase().from("invites").insert(rows).select("id, email, token");
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    const list = (made ?? []) as { id: string; email: string; token: string }[];
    await log("add", `${list.length} ${list.length === 1 ? "person" : "people"} invited`, list.map((l) => l.email).join(", "));
    const res = await fetch("/api/invites/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: list.map((l) => l.id) }) })
      .then((r) => r.json())
      .catch(() => ({ configured: false, sent: 0 }));
    await reload();
    setBusy(false);
    if (res.configured && res.sent === list.length) {
      onToast(`Invite ${list.length === 1 ? "email" : "emails"} sent`);
      return onClose();
    }
    setLinks(list.map((l) => ({ email: l.email, token: l.token })));
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={links ? "Share these invite links" : "Invite people"}
      subtitle={links ? "Email isn’t set up for this workspace yet, so send each person their link." : "They get a link to join with the role you pick."}
      footer={
        links ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={send} disabled={busy}>
              {busy ? "Inviting…" : "Invite"}
            </Button>
          </>
        )
      }
    >
      {links ? (
        <ul className="flex flex-col gap-2">
          {links.map((l) => (
            <li key={l.token} className="flex items-center gap-3 rounded-[12px] bg-white/80 px-3.5 py-2.5">
              <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{l.email}</span>
              <CopyButton text={`${origin}/invite/${l.token}`} label="Copy link" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col gap-4">
          {error && <p className="rounded-[12px] bg-[#FFE8EC] px-3.5 py-2.5 text-[13px] text-[#A3243A]">{error}</p>}
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Work emails</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="riya@company.com, joel@company.com"
              className="rounded-[12px] border border-white bg-white/85 px-3.5 py-2.5 text-[14px] outline-none focus:border-violet"
              autoFocus
            />
          </label>
          <Select label="Role" value={role} onChange={(e) => setRole(e.target.value as Member["role"])} options={ROLE_OPTIONS} />
        </div>
      )}
    </Modal>
  );
}

function NotificationsSection({ onToast }: { onToast: (m: string) => void }) {
  const { data, isAdmin, reload } = useWorkspace();
  const setup = data.company.setup as typeof data.company.setup & { notifications?: Partial<Notif> };
  const n = { ...DEFAULT_NOTIF, ...setup.notifications };
  const days = setup.reminder_days ?? 14;

  async function save(patch: Partial<typeof setup>) {
    const { error } = await supabase()
      .from("companies")
      .update({ setup: { ...setup, ...patch } })
      .eq("id", data.company.id);
    if (error) return onToast(error.message);
    await reload();
    onToast("Saved");
  }

  const rows: [keyof Notif, string, string][] = [
    ["renewals", "Renewal reminders", `${days} days before each renewal`],
    ["failed", "Failed payments", "As soon as an invoice is marked failed"],
    ["requests", "Access and join requests", "When someone asks for an app or to join"],
    ["idle", "Idle seats", "Shown on Savings and Subscriptions"],
  ];
  return (
    <Card>
      <CardHeader icon={<Icon.Bell size={20} />} color="orange" title="Notifications" subtitle="What shows up in the bell for everyone in the workspace" />
      {rows.map(([k, t, s]) => (
        <div key={k} className="flex items-center justify-between gap-4 rounded-[14px] bg-white/70 px-4 py-3">
          <span>
            <span className="block text-[15px] font-semibold text-ink">{t}</span>
            <span className="block text-[12px] text-muted">{s}</span>
          </span>
          <Switch on={n[k]} disabled={!isAdmin} onChange={() => save({ notifications: { ...n, [k]: !n[k] } } as Partial<typeof setup>)} label={t} />
        </div>
      ))}
      <div className="max-w-xs">
        <Select
          label="Remind us about renewals"
          disabled={!isAdmin}
          value={String(days)}
          onChange={(e) => save({ reminder_days: Number(e.target.value) })}
          options={["7", "14", "30", "60", "90"].map((d) => ({ value: d, label: `${d} days before` }))}
        />
      </div>
    </Card>
  );
}

function DataSection({ onToast }: { onToast: (m: string) => void }) {
  const { data, isAdmin, membership, reload } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const counts = [
    ["Subscriptions", data.subscriptions.length],
    ["Employees", data.employees.length],
    ["Seats assigned", data.assignments.length],
    ["Invoices", data.invoices.length],
  ] as const;

  async function rpc(fn: "load_sample_data" | "clear_company_data") {
    setBusy(true);
    const { error } = await supabase().rpc(fn, { p_company: membership.company_id });
    setBusy(false);
    if (error) return onToast(error.message);
    await reload();
    setConfirm(false);
    setTyped("");
    onToast(fn === "load_sample_data" ? "Sample data loaded" : "Workspace data cleared");
  }

  return (
    <Card>
      <CardHeader icon={<Icon.Box size={20} />} color="blue" title="Workspace data" subtitle="What Subnex keeps for this workspace" />
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {counts.map(([k, v]) => (
          <div key={k} className="rounded-[12px] bg-white/80 px-3.5 py-2.5">
            <p className="text-[11px] uppercase tracking-[0.06em] text-muted">{k}</p>
            <p className="text-[20px] font-bold text-ink">{v}</p>
          </div>
        ))}
      </div>
      <p className="text-[13px] text-ink-2">Need a copy? Every page has an Export button, and Reports can download any view as CSV.</p>
      {isAdmin && (
        <div className="flex flex-wrap gap-2.5">
          {data.subscriptions.length === 0 && (
            <Button icon={<Icon.Sparkles size={16} />} disabled={busy} onClick={() => rpc("load_sample_data")}>
              Load sample data
            </Button>
          )}
          <Button variant="danger" icon={<Icon.Trash size={16} />} onClick={() => setConfirm(true)}>
            Clear all data
          </Button>
        </div>
      )}
      {confirm && (
        <Modal
          open
          onClose={() => setConfirm(false)}
          title="Clear all workspace data?"
          subtitle="Deletes every subscription, invoice, seat, request, report and activity, plus employees who don’t sign in. Members and the company stay. This can’t be undone."
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirm(false)}>
                Keep data
              </Button>
              <Button variant="danger" disabled={busy || typed.trim() !== data.company.name} onClick={() => rpc("clear_company_data")}>
                {busy ? "Clearing…" : "Clear everything"}
              </Button>
            </>
          }
        >
          <Input label={`Type “${data.company.name}” to confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} />
        </Modal>
      )}
    </Card>
  );
}

const THEMES: { id: ThemeChoice; label: string; text: string; icon: keyof typeof Icon }[] = [
  { id: "light", label: "Light", text: "Bright lavender", icon: "Sun" },
  { id: "dark", label: "Dark", text: "Easy on the eyes", icon: "Moon" },
  { id: "system", label: "System", text: "Match your device", icon: "Monitor" },
];

function AppearanceSection() {
  const { choice, setTheme } = useTheme();
  return (
    <Card>
      <CardHeader icon={<Icon.Sun size={20} />} color="orange" title="Appearance" subtitle="Only changes how Subnex looks for you" />
      <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-3">
        {THEMES.map((t) => {
          const on = choice === t.id;
          const Ico = Icon[t.icon] as (p: { size?: number }) => React.ReactElement;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setTheme(t.id)}
              className={`group flex flex-col gap-3 rounded-[16px] border p-3 text-left transition duration-200 hover:-translate-y-0.5 ${
                on ? "border-violet bg-violet/10 shadow-[0_10px_24px_-10px_rgba(113,86,217,0.45)]" : "border-white/85 bg-white/50 hover:bg-white/70"
              }`}
            >
              <ThemePreview kind={t.id} />
              <span className="flex items-center gap-2">
                <span className={`flex size-8 items-center justify-center rounded-[10px] transition group-hover:rotate-12 ${on ? "bg-violet text-white" : "bg-violet/12 text-violet"}`}>
                  <Ico size={17} />
                </span>
                <span className="flex flex-col">
                  <span className="text-[14px] font-semibold text-ink">{t.label}</span>
                  <span className="text-[12px] text-muted">{t.text}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/** Tiny picture of the app in each theme (fixed colours, so it looks the same in either mode). */
function ThemePreview({ kind }: { kind: ThemeChoice }) {
  const half = (bg: string, side: string, cardBg: string, line: string) => (
    <span className="flex h-full flex-1 gap-1.5 p-2" style={{ background: bg }}>
      <span className="w-4 rounded-[4px]" style={{ background: side }} />
      <span className="flex flex-1 flex-col gap-1.5">
        <span className="h-2 w-2/3 rounded-full" style={{ background: line }} />
        <span className="flex flex-1 gap-1.5">
          <span className="flex-1 rounded-[5px]" style={{ background: "linear-gradient(135deg,#7156D9,#A68AF8)" }} />
          <span className="flex-1 rounded-[5px]" style={{ background: cardBg }} />
        </span>
      </span>
    </span>
  );
  const light = half("#D7D1ED", "rgba(255,255,255,.7)", "rgba(255,255,255,.65)", "#171721");
  const dark = half("#110F19", "#211D31", "#211D31", "#EEEBF8");
  return (
    <span className="flex h-20 overflow-hidden rounded-[12px] ring-1 ring-ink/10">
      {kind === "light" ? light : kind === "dark" ? dark : (
        <>
          {light}
          {dark}
        </>
      )}
    </span>
  );
}

function SecuritySection({ onToast }: { onToast: (m: string) => void }) {
  const { me } = useWorkspace();
  const router = useRouter();
  const [sent, setSent] = useState(false);
  return (
    <Card>
      <CardHeader icon={<Icon.Lock size={20} />} color="coral" title="Security" subtitle={`Signed in as ${me.email}`} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white/70 px-4 py-3">
        <span>
          <span className="block text-[15px] font-semibold text-ink">Password</span>
          <span className="block text-[12px] text-muted">{sent ? `Reset link sent to ${me.email}` : "We email you a link to set a new one"}</span>
        </span>
        <Button
          variant="secondary"
          disabled={sent}
          onClick={async () => {
            const { error } = await supabase().auth.resetPasswordForEmail(me.email, { redirectTo: callbackUrl("/reset-password") });
            if (error) return onToast(error.message);
            setSent(true);
          }}
        >
          Change password
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white/70 px-4 py-3">
        <span>
          <span className="block text-[15px] font-semibold text-ink">Sign out everywhere</span>
          <span className="block text-[12px] text-muted">Ends your session on every device</span>
        </span>
        <Button
          variant="secondary"
          icon={<Icon.LogOut size={16} />}
          onClick={async () => {
            await supabase().auth.signOut({ scope: "global" });
            router.replace("/signin");
          }}
        >
          Sign out
        </Button>
      </div>
    </Card>
  );
}

function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: () => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange} className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? "bg-violet" : "bg-ink/15"} disabled:opacity-60`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}
