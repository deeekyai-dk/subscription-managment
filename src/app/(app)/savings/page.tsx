"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Card, CardHeader, EmptyState, Modal, PageHeader, StatusPill, Toast, ViewAll } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { LEAK_META, findLeaks, type Leak, type LeakType } from "@/lib/leaks";
import { liveSub } from "@/lib/people";
import { fmtDate, inr, today, yearlyCost } from "@/lib/data";

const TYPES: LeakType[] = ["unused", "duplicate", "ex-employee", "oversized", "auto-renew"];
const TYPE_ICON: Record<LeakType, keyof typeof Icon> = {
  unused: "Clock",
  duplicate: "Copy",
  "ex-employee": "LogOut",
  oversized: "ArrowDown",
  "auto-renew": "Renew",
};

export default function SavingsPage() {
  const { data, canEdit, reload, log } = useWorkspace();
  const [all, setAll] = useState(false);
  const [confirm, setConfirm] = useState<Leak[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const { leaks, total } = useMemo(() => findLeaks(data), [data]);
  const real = leaks.filter((l) => l.type !== "auto-renew");
  const quick = real.filter((l) => l.quick);
  const quickTotal = quick.reduce((a, l) => a + l.yearly, 0);
  const risky = leaks.filter((l) => l.type === "auto-renew");
  const riskyTotal = risky.reduce((a, l) => a + l.yearly, 0);
  const spendYear = data.subscriptions.filter(liveSub).reduce((a, s) => a + yearlyCost(s), 0);
  const subsWithLeaks = new Set(real.map((l) => l.sub.id)).size;

  const byType = TYPES.map((t) => {
    const l = leaks.filter((x) => x.type === t);
    return { t, n: l.length, sum: l.reduce((a, x) => a + x.yearly, 0), seats: l.reduce((a, x) => a + (x.dropSeats ?? 0), 0) };
  });
  const typeSum = byType.filter((x) => x.t !== "auto-renew").reduce((a, x) => a + x.sum, 0);

  const byTeam = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of real) for (const [k, v] of Object.entries(l.byTeam)) m.set(k, (m.get(k) ?? 0) + v);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [real]);

  const t = today();
  const saved = data.activity.filter((a) => a.kind === "saved" && a.amount && new Date(a.created_at).getFullYear() === t.getFullYear());
  const savedYear = saved.reduce((a, x) => a + (x.amount ?? 0), 0);
  const quarterStart = new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1);
  const prevQuarterStart = new Date(quarterStart.getFullYear(), quarterStart.getMonth() - 3, 1);
  const inRange = (a: { created_at: string }, from: Date, to: Date) => new Date(a.created_at) >= from && new Date(a.created_at) < to;
  const thisQ = saved.filter((a) => inRange(a, quarterStart, new Date(8.64e15))).reduce((s, a) => s + (a.amount ?? 0), 0);
  const prevQ = data.activity.filter((a) => a.kind === "saved" && inRange(a, prevQuarterStart, quarterStart)).reduce((s, a) => s + (a.amount ?? 0), 0);
  const months = Array.from({ length: t.getMonth() + 1 }, (_, i) => new Date(t.getFullYear(), i, 1));
  const cumulative = months.map((m) => ({
    label: m.toLocaleDateString("en-US", { month: "short" }),
    value: saved.filter((a) => new Date(a.created_at) < new Date(m.getFullYear(), m.getMonth() + 1, 1)).reduce((s, a) => s + (a.amount ?? 0), 0),
  }));

  // Arriving from "Review" on an overlap: show every leak and highlight that group.
  useEffect(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h) return;
    setAll(true);
    setFlash(h);
    setTimeout(() => document.getElementById(h)?.scrollIntoView({ behavior: "smooth", block: "center" }), 150);
    const id = setTimeout(() => setFlash(null), 3000);
    return () => clearTimeout(id);
  }, []);

  async function fix(list: Leak[]) {
    setBusy(true);
    const sb = supabase();
    let done = 0;
    let amount = 0;
    for (const l of list) {
      const s = l.sub;
      let error: { message: string } | null = null;
      if (l.type === "duplicate") {
        ({ error } = await sb.from("subscriptions").update({ status: "cancelled", auto_renew: false }).eq("id", s.id));
      } else if (l.type === "auto-renew") {
        ({ error } = await sb.from("subscriptions").update({ auto_renew: false }).eq("id", s.id));
      } else {
        if (l.assignmentIds?.length) ({ error } = await sb.from("assignments").delete().in("id", l.assignmentIds));
        if (!error && l.dropSeats) {
          // Re-read the seat count: an earlier fix in this batch may have changed it.
          const { data: cur } = await sb.from("subscriptions").select("seats_total, cost").eq("id", s.id).single();
          const seats = Number(cur?.seats_total ?? s.seats_total);
          const cost = Number(cur?.cost ?? s.cost);
          const next = Math.max(1, seats - l.dropSeats);
          ({ error } = await sb.from("subscriptions").update({ seats_total: next, cost: Math.round((cost * next) / Math.max(1, seats)) }).eq("id", s.id));
        }
      }
      if (error) {
        setToast(error.message);
        continue;
      }
      done++;
      if (l.type === "auto-renew") await log("info", "Auto-renew off", `${s.name} · review before ${fmtDate(s.renewal_date)}`);
      else {
        amount += l.yearly;
        await log("saved", `${l.action} · ${s.name}`, l.detail, Math.round(l.yearly));
      }
    }
    await reload();
    setBusy(false);
    setConfirm(null);
    if (done) setToast(amount ? `Done. ${inr(amount)} a year saved. Tell the vendor so the next bill drops.` : "Auto-renew turned off. You’ll get a reminder instead.");
  }

  const rows = all ? leaks : leaks.slice(0, 6);
  const fixable = total ? Math.round((quickTotal / total) * 100) : 0;

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            Money leakage
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16996A]/12 px-2.5 py-1 text-[12px] font-medium text-[#16996A]">
              <span className="size-1.5 rounded-full bg-[#16996A]" /> Live scan
            </span>
          </span>
        }
        subtitle={
          real.length
            ? `Subnex found ${inr(total)} a year in wasted spend across ${subsWithLeaks} ${subsWithLeaks === 1 ? "subscription" : "subscriptions"}. ${quick.length} ${quick.length === 1 ? "fix" : "fixes"} can be done today.`
            : "Unused seats, duplicate tools and risky renewals show up here."
        }
      />

      <SampleDataBanner />

      <div className="grid gap-4 lg:grid-cols-[560fr_280fr_280fr]">
        <div className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-[20px] border border-white/35 p-6 text-white shadow-[0_12px_24px_-6px_rgba(113,86,217,0.35)]" style={{ background: "linear-gradient(135deg,#7156D9,#A68AF8)" }}>
          <span className="pointer-events-none absolute -right-10 -top-16 size-[170px] rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2.5">
              <span className="flex items-center gap-2.5 text-[15px] font-semibold">
                <span className="flex size-9 items-center justify-center rounded-[10px] bg-white/92 text-violet">
                  <Icon.Wallet size={20} />
                </span>
                Potential savings
              </span>
              <span className="text-[40px] font-bold leading-[48px]">
                {inr(total)} <span className="text-[18px] font-normal text-white/85">/ year</span>
              </span>
              <span className="text-[13px] text-white/85">
                ≈ {inr(total / 12)} lost every month{spendYear ? ` · ${((total / spendYear) * 100).toFixed(1)}% of your SaaS spend` : ""}
              </span>
            </div>
            <Ring pct={fixable} />
          </div>
          <div className="relative flex flex-wrap gap-2.5">
            {canEdit && quick.length > 0 && (
              <button type="button" onClick={() => setConfirm(quick)} className="flex h-11 items-center gap-2 rounded-[12px] bg-white px-4 text-[14px] font-semibold text-violet hover:bg-white/90">
                <Icon.Bolt size={18} /> Fix {quick.length} quick {quick.length === 1 ? "win" : "wins"}
              </button>
            )}
            {leaks.length > 6 && (
              <button
                type="button"
                onClick={() => {
                  setAll(true);
                  document.getElementById("fix-first")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="flex h-11 items-center gap-1.5 rounded-[12px] border border-white/60 px-4 text-[14px] font-semibold text-white hover:bg-white/10"
              >
                See all {leaks.length} leaks <Icon.ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>

        <Card>
          <CardHeader icon={<Icon.Alert size={20} />} color="coral" title="Leaking right now" />
          <span className="text-[28px] font-bold text-ink">
            {inr(total / 365)} <span className="text-[14px] font-normal text-muted">/ day</span>
          </span>
          <span className="text-[13px] text-ink-2">Lost to idle seats, leavers and duplicate tools</span>
          <span className="mt-auto flex h-10 items-end gap-1.5">
            {byType
              .filter((x) => x.t !== "auto-renew")
              .map((x) => (
                <span key={x.t} title={`${LEAK_META[x.t].title}: ${inr(x.sum)}/yr`} className="w-4 rounded-t-[4px]" style={{ height: `${Math.max(12, (x.sum / Math.max(1, ...byType.map((y) => y.sum))) * 100)}%`, background: LEAK_META[x.t].color }} />
              ))}
          </span>
        </Card>

        <Card>
          <CardHeader icon={<Icon.Renew size={20} />} color="orange" title="Renewals at risk" />
          <span className="text-[28px] font-bold text-ink">
            {inr(riskyTotal)} <span className="text-[14px] font-normal text-muted">/ year</span>
          </span>
          <span className="text-[13px] text-ink-2">
            {risky.length ? `${risky.length} auto-${risky.length === 1 ? "renews" : "renew"} in 30 days with waste` : "No risky auto-renewals in the next 30 days"}
          </span>
          {risky.length > 0 && (
            <span className="mt-auto flex flex-wrap items-center gap-2">
              <span className="flex -space-x-1.5">
                {risky.slice(0, 4).map((l) => (
                  <span key={l.id} className="rounded-[8px] ring-2 ring-white">
                    <VendorMark vendor={l.sub.vendor} name={l.sub.name} size={24} />
                  </span>
                ))}
              </span>
              <StatusPill tone="orange">{risky[0].sub.name.split(" ")[0]} {risky[0].detail.match(/in \d+ days?/)?.[0]}</StatusPill>
            </span>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[740fr_400fr]">
        <Card>
          <CardHeader icon={<Icon.Chart size={20} />} title="Where money is leaking" subtitle={`${byType.filter((x) => x.n).length} leak types · ${inr(total)} a year`} />
          {typeSum > 0 && (
            <div className="flex h-2 gap-1.5">
              {byType.filter((x) => x.sum && x.t !== "auto-renew").map((x) => (
                <span key={x.t} className="rounded-full" style={{ flex: x.sum, background: LEAK_META[x.t].color }} />
              ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {byType.map((x) => {
              const Ico = Icon[TYPE_ICON[x.t]] as (p: { size?: number }) => React.ReactElement;
              const pct = typeSum ? Math.round((x.sum / typeSum) * 100) : 0;
              return (
                <div key={x.t} className="flex flex-col gap-2.5 rounded-[14px] border border-white bg-white/70 p-3.5">
                  <span className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-[10px] text-white" style={{ background: LEAK_META[x.t].color }}>
                      <Ico size={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-ink">{LEAK_META[x.t].title}</span>
                      <span className="block truncate text-[12px] text-muted">{typeLine(x.t, x.n, x.seats)}</span>
                    </span>
                  </span>
                  <span className="flex items-center justify-between">
                    <span className="text-[18px] font-bold text-ink">
                      {inr(x.sum)} <span className="text-[12px] font-normal text-muted">/yr</span>
                    </span>
                    <StatusPill tone={LEAK_META[x.t].tone}>{x.t === "auto-renew" ? "at risk" : `${pct}%`}</StatusPill>
                  </span>
                </div>
              );
            })}
            <div className="flex flex-col justify-center gap-1 rounded-[14px] border border-dashed border-ink/15 p-3.5 text-[12px] text-muted">
              <span className="font-semibold text-ink-2">Shadow IT</span>
              Apps people pay for on their own cards. Import card statements in Invoices to spot them.
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader icon={<Icon.Users size={20} />} color="blue" title="Leakage by team" subtitle="Where idle spend sits" />
          {byTeam.length === 0 ? (
            <p className="py-2 text-[13px] text-muted">No leaks found. Nice.</p>
          ) : (
            byTeam.slice(0, 6).map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1.5">
                <span className="flex justify-between text-[14px]">
                  <span className="text-ink">{k}</span>
                  <span className="font-semibold text-ink">{inr(v)} /yr</span>
                </span>
                <span className="h-1.5 rounded-full bg-[#D8D5E7]">
                  <span className="block h-full rounded-full bg-gradient-to-r from-[#FF8A9F] to-[#FF4F79]" style={{ width: `${(v / byTeam[0][1]) * 100}%` }} />
                </span>
              </div>
            ))
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[740fr_400fr]">
        <Card>
          <div id="fix-first" className="scroll-mt-24">
            <CardHeader
              icon={<Icon.Bolt size={20} />}
              title="Fix these first"
              subtitle="Biggest savings on top · one click to act"
              action={leaks.length > 6 ? <ViewAll onClick={() => setAll(!all)}>{all ? "Show top 6" : `View all ${leaks.length}`}</ViewAll> : undefined}
            />
          </div>
          {leaks.length === 0 ? (
            <EmptyState icon={<Icon.Check size={22} />} title="No leaks right now" text="Every paid seat is in use and no two tools do the same job." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-ink/8 text-left text-[11px] uppercase tracking-[0.06em] text-muted">
                    <th className="py-2 font-medium">App & issue</th>
                    <th className="py-2 font-medium">Type</th>
                    <th className="py-2 font-medium">Saving / yr</th>
                    <th className="py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {rows.map((l) => {
                    const anchor = l.groupId ? `overlap-${l.groupId}` : undefined;
                    return (
                      <tr key={l.id} id={anchor} className={`transition-colors ${flash && flash === anchor ? "bg-lime/30" : ""}`}>
                        <td className="py-2.5 pr-3">
                          <span className="flex items-center gap-3">
                            <VendorMark vendor={l.sub.vendor} name={l.sub.name} size={30} />
                            <span className="min-w-0">
                              <span className="block truncate text-[15px] font-semibold text-ink">{l.sub.name}</span>
                              <span className="block max-w-[300px] truncate text-[12px] text-muted" title={l.detail}>{l.detail}</span>
                            </span>
                          </span>
                        </td>
                        <td className="w-[1%] whitespace-nowrap py-2.5 pr-4">
                          <StatusPill tone={LEAK_META[l.type].tone}>{LEAK_META[l.type].label}</StatusPill>
                        </td>
                        <td className="w-[1%] whitespace-nowrap py-2.5 pr-4 text-[15px] font-semibold text-[#16996A]">{inr(l.yearly)}</td>
                        <td className="w-[1%] whitespace-nowrap py-2.5 text-right">
                          {canEdit && (
                            <Button variant={l === rows[0] ? "primary" : "secondary"} className="!h-8 !px-3 !text-[13px]" onClick={() => setConfirm([l])}>
                              {l.action}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader icon={<Icon.Chart size={20} />} color="teal" title="Savings tracker" subtitle="Realised with Subnex this year" />
          <span className="flex flex-wrap items-center gap-2.5">
            <span className="text-[28px] font-bold text-ink">{inr(savedYear)}</span>
            {prevQ > 0 && <StatusPill tone="green">{thisQ >= prevQ ? "↑" : "↓"} {Math.abs(Math.round(((thisQ - prevQ) / prevQ) * 100))}% vs last quarter</StatusPill>}
          </span>
          <GrowthChart points={cumulative} />
          <p className="text-[11px] uppercase tracking-[0.06em] text-muted">Recently saved</p>
          {saved.length === 0 ? (
            <p className="text-[13px] text-muted">Fix a leak and it’s tracked here.</p>
          ) : (
            saved.slice(0, 3).map((a) => (
              <div key={a.id} className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-[#16996A]/12 text-[#16996A]">
                  <Icon.Check size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-ink">{a.title}</span>
                  <span className="block truncate text-[12px] text-muted">{fmtDate(a.created_at.slice(0, 10), { month: "short", day: "numeric" })}{a.detail ? ` · ${a.detail}` : ""}</span>
                </span>
                <span className="shrink-0 text-[13px] font-semibold text-[#16996A]">+{inr(a.amount ?? 0)}/yr</span>
              </div>
            ))
          )}
        </Card>
      </div>

      {confirm && (
        <Modal
          open
          onClose={() => setConfirm(null)}
          title={confirm.length === 1 ? `${confirm[0].action}: ${confirm[0].sub.name}` : `Fix ${confirm.length} quick wins`}
          subtitle={confirm.some((l) => l.type !== "auto-renew") ? `Saves about ${inr(confirm.filter((l) => l.type !== "auto-renew").reduce((a, l) => a + l.yearly, 0))} a year.` : "Stops the renewal from going through on its own."}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                Not now
              </Button>
              <Button onClick={() => fix(confirm)} disabled={busy}>
                {busy ? "Fixing…" : confirm.length === 1 ? confirm[0].action : "Fix all"}
              </Button>
            </>
          }
        >
          <ul className="flex max-h-[320px] flex-col divide-y divide-ink/6 overflow-y-auto rounded-[14px] bg-white/70">
            {confirm.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <VendorMark vendor={l.sub.vendor} name={l.sub.name} size={26} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-ink">{l.sub.name}</span>
                  <span className="block truncate text-[12px] text-muted">{whatHappens(l)}</span>
                </span>
                {l.type !== "auto-renew" && <span className="text-[13px] font-semibold text-[#16996A]">{inr(l.yearly)}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-muted">Subnex updates your records. Lower the plan with each vendor too, so the next bill actually drops.</p>
        </Modal>
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function typeLine(t: LeakType, n: number, seats: number) {
  if (!n) return "None found";
  if (t === "unused") return `${seats} seats idle 30+ days`;
  if (t === "duplicate") return `${n} ${n === 1 ? "app does" : "apps do"} the same job`;
  if (t === "ex-employee") return `${seats} seats of people leaving`;
  if (t === "oversized") return `${seats} seats never handed out`;
  return `${n} renew in 30 days`;
}

function whatHappens(l: Leak) {
  if (l.type === "duplicate") return "Marked cancelled, auto-renew off";
  if (l.type === "auto-renew") return "Auto-renew off, reminder instead";
  if (l.assignmentIds?.length) return `${l.assignmentIds.length} seats removed, seat count lowered`;
  return `Seat count lowered by ${l.dropSeats}`;
}

function Ring({ pct }: { pct: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative hidden size-[132px] shrink-0 items-center justify-center sm:flex">
      <svg width={132} height={132} className="absolute -rotate-90" aria-hidden="true">
        <circle cx={66} cy={66} r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={10} />
        <circle cx={66} cy={66} r={r} fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="flex flex-col items-center leading-tight">
        <span className="text-[26px] font-bold">{pct}%</span>
        <span className="text-[11px] text-white/85">fixable today</span>
      </span>
    </span>
  );
}

function GrowthChart({ points }: { points: { label: string; value: number }[] }) {
  const W = 340;
  const H = 96;
  const max = Math.max(1, ...points.map((p) => p.value));
  const x = (i: number) => 6 + (i / Math.max(1, points.length - 1)) * (W - 12);
  const y = (v: number) => 8 + (1 - v / max) * (H - 16);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  // Show at most 6 month labels.
  const every = Math.ceil(points.length / 6);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Savings so far this year: ${inr(last?.value ?? 0)}`}>
        <defs>
          <linearGradient id="sv" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#0DA699" stopOpacity="0.3" />
            <stop offset="1" stopColor="#0DA699" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {points.length > 1 && <path d={`${line} L${x(points.length - 1)},${H} L${x(0)},${H} Z`} fill="url(#sv)" />}
        <path d={line} fill="none" stroke="#16996A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {last && <circle cx={x(points.length - 1)} cy={y(last.value)} r={5} fill="#fff" stroke="#16996A" strokeWidth={2.5} />}
      </svg>
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        {points.map((p, i) => (
          <span key={p.label} className={i === points.length - 1 ? "font-semibold text-[#16996A]" : ""}>
            {i % every === 0 || i === points.length - 1 ? p.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
