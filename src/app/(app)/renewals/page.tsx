"use client";

import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Bar, Button, Card, CardHeader, EmptyState, Modal, PageHeader, Select, Toast, ViewAll } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { renewalAdvice, type Advice } from "@/lib/insights";
import { liveSub } from "@/lib/people";
import {
  daysUntil, fmtDate, idleAssignments, inr, inrShort, parseDate, seatsUsed, subState, toISODate, today, type Subscription,
} from "@/lib/data";

type Range = 30 | 90 | 365;
const DAY = 86400000;

function nextRenewal(s: Subscription) {
  const d = parseDate(s.renewal_date) ?? today();
  const n = new Date(d);
  if (s.billing_cycle === "yearly") n.setFullYear(n.getFullYear() + 1);
  else n.setMonth(n.getMonth() + 1);
  return toISODate(n);
}

const dotColor = (d: number) => (d <= 7 ? "#DB334D" : d <= 30 ? "#ED7A1A" : "#7156D9");

export default function RenewalsPage() {
  const { data, canEdit, isAdmin, reload, log, membership } = useWorkspace();
  const [range, setRange] = useState<Range>(90);
  const [showAll, setShowAll] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ s: Subscription; advice: Advice } | null>(null);
  const [negotiate, setNegotiate] = useState<Subscription | null>(null);
  const [reminders, setReminders] = useState(false);
  const calRef = useRef<HTMLDivElement>(null);

  const live = data.subscriptions.filter((s) => s.status !== "cancelled" && s.renewal_date);
  const upcoming = useMemo(
    () =>
      live
        .map((s) => ({ s, d: daysUntil(s.renewal_date)! }))
        .filter(({ d }) => d >= 0 && d <= range)
        .sort((a, b) => a.d - b.d),
    [live, range],
  );
  const overdue = live.filter((s) => subState(s) === "expired");
  const t = today();
  const monthEnd = new Date(t.getFullYear(), t.getMonth() + 1, 0);
  const thisMonth = live.filter((s) => {
    const d = parseDate(s.renewal_date)!;
    return d >= t && d <= monthEnd;
  });
  const thisMonthTotal = thisMonth.reduce((a, s) => a + s.cost, 0);
  const rangeTotal = upcoming.reduce((a, x) => a + x.s.cost, 0);
  const decisions = [...overdue.map((s) => ({ s, d: daysUntil(s.renewal_date)! })), ...upcoming];

  async function renew(s: Subscription) {
    setBusy(s.id);
    const sb = supabase();
    const next = nextRenewal(s);
    const { error } = await sb.from("subscriptions").update({ renewal_date: next }).eq("id", s.id);
    if (error) {
      setBusy(null);
      return setToast(error.message);
    }
    await sb.from("invoices").insert({
      company_id: membership.company_id,
      subscription_id: s.id,
      number: `INV-${toISODate(t).slice(2, 7).replace("-", "")}-${Math.floor(Math.random() * 900 + 100)}`,
      amount: s.cost,
      issued_on: toISODate(t),
      due_on: s.renewal_date && s.renewal_date > toISODate(t) ? s.renewal_date : toISODate(t),
      status: "upcoming",
      payment_method: s.payment_method,
    });
    await log("done", "Renewal confirmed", `${s.name} · ${inr(s.cost)} · next ${fmtDate(next)}`);
    await reload();
    setBusy(null);
    setToast(`${s.name} renewed until ${fmtDate(next)}`);
  }

  async function apply() {
    if (!confirm) return;
    const { s, advice } = confirm;
    const sb = supabase();
    if (advice.kind === "downgrade") {
      const { error } = await sb.from("subscriptions").update({ seats_total: advice.seats, cost: Math.round(s.cost - advice.saving) }).eq("id", s.id);
      if (error) return setToast(error.message);
      await log("done", "Seats reduced", `${s.name} · ${s.seats_total} → ${advice.seats} · save ${inr(advice.saving)}`);
      setToast(`${s.name} now has ${advice.seats} seats`);
    } else if (advice.kind === "cancel") {
      const { error } = await sb.from("subscriptions").update({ status: "cancelled", auto_renew: false }).eq("id", s.id);
      if (error) return setToast(error.message);
      await log("remove", "Subscription cancelled", `${s.name} · save ${inr(s.cost)}`);
      setToast(`${s.name} cancelled. Remember to cancel it with the vendor too.`);
    }
    await reload();
    setConfirm(null);
  }

  async function toggleAuto(s: Subscription) {
    setBusy("auto" + s.id);
    const { error } = await supabase().from("subscriptions").update({ auto_renew: !s.auto_renew }).eq("id", s.id);
    if (error) setToast(error.message);
    else await log("info", s.auto_renew ? "Auto-renew off" : "Auto-renew on", s.name);
    await reload();
    setBusy(null);
  }

  return (
    <>
      <PageHeader
        title="Renewals"
        subtitle={
          live.length
            ? thisMonth.length
              ? `${thisMonth.length} ${thisMonth.length === 1 ? "renewal" : "renewals"} left this month, worth ${inr(thisMonthTotal)}. Decide before they auto-renew.`
              : "Nothing else renews this month."
            : "Every renewal date, so nothing renews by surprise."
        }
        actions={
          <>
            <Button variant="secondary" icon={<Icon.Calendar size={18} />} onClick={() => calRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}>
              Calendar view
            </Button>
            {isAdmin && (
              <Button icon={<Icon.Bell size={18} />} onClick={() => setReminders(true)}>
                Set reminders
              </Button>
            )}
          </>
        }
      />

      <SampleDataBanner />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardHeader
            icon={<Icon.Renew size={20} />}
            color="orange"
            title={range === 365 ? "Next 12 months" : `Next ${range} days`}
            subtitle={`${upcoming.length} ${upcoming.length === 1 ? "renewal" : "renewals"} · ${inr(rangeTotal)} total`}
          />
          <div className="flex gap-1.5">
            {([30, 90, 365] as Range[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => setRange(r)}
                className={`rounded-full px-3.5 py-1.5 text-[14px] transition ${range === r ? "bg-ink text-white" : "bg-white/70 text-ink hover:bg-white"}`}
              >
                {r === 365 ? "12 months" : `${r} days`}
              </button>
            ))}
          </div>
        </div>
        <Timeline items={upcoming} range={range} />
      </Card>

      <div className="grid gap-4 xl:grid-cols-[760fr_380fr]">
        <Card>
          <CardHeader
            icon={<Icon.List size={20} />}
            title="Needs a decision"
            subtitle="Our suggestion is based on the last 30 days of usage"
            action={decisions.length > 3 ? <ViewAll onClick={() => setShowAll(!showAll)}>{showAll ? "Show less" : `See all ${decisions.length}`}</ViewAll> : undefined}
          />
          {decisions.length === 0 ? (
            <EmptyState icon={<Icon.Calendar size={22} />} title="Nothing to decide" text={`No renewals in the next ${range === 365 ? "12 months" : `${range} days`}. Add renewal dates to your subscriptions to see them here.`} />
          ) : (
            (showAll ? decisions : decisions.slice(0, 3)).map(({ s, d }) => (
              <Decision
                key={s.id}
                s={s}
                days={d}
                advice={renewalAdvice(s, data)}
                used={seatsUsed(s.id, data.assignments)}
                active={seatsUsed(s.id, data.assignments) - idleAssignments(s.id, data.assignments).length}
                canEdit={canEdit}
                busy={busy === s.id}
                onRenew={() => renew(s)}
                onNegotiate={() => setNegotiate(s)}
                onApply={(advice) => setConfirm({ s, advice })}
              />
            ))
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <div ref={calRef}>
            <MonthCalendar subs={live} />
          </div>
          <Card>
            <CardHeader icon={<Icon.Gear size={20} />} color="teal" title="Auto-renew" subtitle="Turn off to get a reminder instead" />
            {live.filter(liveSub).length === 0 ? (
              <p className="py-2 text-[13px] text-muted">No subscriptions yet.</p>
            ) : (
              <ul className="flex max-h-[260px] flex-col gap-2.5 overflow-y-auto pr-1">
                {live
                  .filter(liveSub)
                  .sort((a, b) => (a.renewal_date ?? "").localeCompare(b.renewal_date ?? ""))
                  .map((s) => (
                    <li key={s.id} className="flex items-center gap-3">
                      <VendorMark vendor={s.vendor} name={s.name} size={28} />
                      <span className="min-w-0 flex-1 truncate text-[15px] text-ink">{s.name}</span>
                      <Switch on={s.auto_renew} disabled={!canEdit || busy === "auto" + s.id} onChange={() => toggleAuto(s)} label={`Auto-renew ${s.name}`} />
                    </li>
                  ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {confirm && (
        <Modal
          open
          onClose={() => setConfirm(null)}
          title={confirm.advice.kind === "cancel" ? `Cancel ${confirm.s.name}?` : `Reduce ${confirm.s.name} seats?`}
          subtitle={confirm.advice.text}
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                Keep as is
              </Button>
              <Button variant={confirm.advice.kind === "cancel" ? "danger" : "primary"} onClick={apply}>
                {confirm.advice.kind === "cancel" ? "Cancel subscription" : `Change to ${confirm.advice.kind === "downgrade" ? confirm.advice.seats : ""} seats`}
              </Button>
            </>
          }
        >
          <p className="text-[14px] text-ink-2">
            {confirm.advice.kind === "cancel"
              ? `Subnex marks it cancelled and stops counting its ${inr(confirm.s.cost)} ${confirm.s.billing_cycle === "yearly" ? "a year" : "a month"}. Cancel it with the vendor too so you aren’t charged on ${fmtDate(confirm.s.renewal_date)}.`
              : `Subnex updates the seat count and cost. Ask the vendor to lower your plan before ${fmtDate(confirm.s.renewal_date)} so the saving shows up on the next bill.`}
          </p>
        </Modal>
      )}
      {negotiate && <NegotiateModal s={negotiate} onClose={() => setNegotiate(null)} onToast={setToast} />}
      <RemindersModal open={reminders} onClose={() => setReminders(false)} onToast={setToast} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function Timeline({ items, range }: { items: { s: Subscription; d: number }[]; range: Range }) {
  const t = today();
  const start = new Date(t.getFullYear(), t.getMonth(), 1);
  const end = new Date(t.getTime() + range * DAY);
  const span = end.getTime() - start.getTime();
  const pos = (d: Date) => ((d.getTime() - start.getTime()) / span) * 100;
  const todayX = pos(t);

  // Month ticks
  const ticks: { x: number; label: string }[] = [];
  for (let m = new Date(start); m <= end; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    ticks.push({ x: pos(m), label: m.toLocaleDateString("en-US", { month: "short", year: range === 365 && m.getMonth() !== 0 ? undefined : "numeric" }) });
  }

  // Cards go in up to two rows; a label that would still overlap only gets its dot.
  const rows: number[] = [-100, -100];
  const placed = items.map((it) => {
    const x = pos(parseDate(it.s.renewal_date)!);
    const row = rows.findIndex((last) => x - last >= 11);
    if (row >= 0) rows[row] = x;
    return { ...it, x, row };
  });

  if (!items.length)
    return <p className="py-6 text-center text-[13px] text-muted">No renewals in this window.</p>;

  return (
    <div className="overflow-x-auto">
      <div className="relative mx-3 min-w-[760px]" style={{ height: 190 }}>
        {placed.map((p) =>
          p.row < 0 ? null : (
            <div key={p.s.id} className="absolute flex flex-col items-center" style={{ left: `${p.x}%`, top: p.row === 0 ? 46 : 0, transform: "translateX(-50%)" }}>
              <div className="flex items-center gap-2 whitespace-nowrap rounded-[12px] border border-white bg-white/90 px-2.5 py-1.5 shadow-[0_6px_16px_-8px_rgba(80,60,160,0.35)]">
                <VendorMark vendor={p.s.vendor} name={p.s.name} size={24} />
                <span className="leading-tight">
                  <span className="block text-[13px] font-semibold text-ink">{fmtDate(p.s.renewal_date, { month: "short", day: "numeric" })}</span>
                  <span className="block text-[11px] text-muted">{inrShort(p.s.cost)}</span>
                </span>
              </div>
              <span className="w-px" style={{ height: p.row === 0 ? 34 : 80, background: dotColor(p.d) }} />
            </div>
          ),
        )}
        <div className="absolute inset-x-0 h-1.5 rounded-full bg-[#D8D5E7]" style={{ top: 126 }} />
        <div className="absolute left-0 h-1.5 rounded-full" style={{ top: 126, width: `${todayX}%`, background: "linear-gradient(90deg,#C6FF00,#9BE15D 70%,#0DA699)" }} />
        {placed.map((p) => (
          <span
            key={p.s.id}
            title={`${p.s.name} · ${fmtDate(p.s.renewal_date)}`}
            className="absolute size-3 -translate-x-1/2 rounded-full ring-2 ring-white"
            style={{ left: `${p.x}%`, top: 123, background: dotColor(p.d) }}
          />
        ))}
        <span className="absolute size-4 -translate-x-1/2 rounded-full border-[3px] border-ink bg-lime" style={{ left: `${todayX}%`, top: 121 }} />
        <span className="absolute -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-0.5 text-[11px] font-semibold text-white" style={{ left: `${Math.max(4, todayX)}%`, top: 146 }}>
          Today · {fmtDate(toISODate(t), { month: "short", day: "numeric" })}
        </span>
        {ticks.map((k) => (
          <span key={k.label + k.x} className="absolute text-[12px] text-ink-2" style={{ left: `${k.x}%`, top: 146 }}>
            {Math.abs(k.x - todayX) > 7 && k.label}
            <span className="absolute -top-[26px] left-0 h-4 w-px bg-ink/15" />
          </span>
        ))}
      </div>
    </div>
  );
}

function Decision({
  s,
  days,
  advice,
  used,
  active,
  canEdit,
  busy,
  onRenew,
  onNegotiate,
  onApply,
}: {
  s: Subscription;
  days: number;
  advice: Advice;
  used: number;
  active: number;
  canEdit: boolean;
  busy: boolean;
  onRenew: () => void;
  onNegotiate: () => void;
  onApply: (a: Advice) => void;
}) {
  const pct = (used / Math.max(1, s.seats_total)) * 100;
  const tone = days < 0 ? "red" : days <= 7 ? "orange" : days <= 30 ? "violet" : "red";
  const tile = { red: "bg-[#DB334D]/10 text-[#DB334D]", orange: "bg-[#F5902A]/15 text-[#ED7A1A]", violet: "bg-violet/12 text-violet" }[tone];
  const chip = {
    renew: "bg-[#16996A]/10 text-[#16996A]",
    downgrade: "bg-[#F5902A]/15 text-[#C75C0A]",
    cancel: "bg-[#DB334D]/10 text-[#DB334D]",
  }[advice.kind];
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[16px] border border-white bg-white/70 p-4">
      <span className={`flex size-[60px] shrink-0 flex-col items-center justify-center rounded-[12px] ${tile}`}>
        <span className="text-[22px] font-bold leading-6">{Math.abs(days)}</span>
        <span className="text-[11px]">{days < 0 ? "days ago" : days === 1 ? "day" : "days"}</span>
      </span>
      <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
        <span className="flex items-center gap-2.5">
          <VendorMark vendor={s.vendor} name={s.name} size={28} />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold text-ink">{s.name}</span>
            <span className="block truncate text-[12px] text-muted">
              {[s.plan, `${s.seats_total} seats`, `${days < 0 ? "expired" : "renews"} ${fmtDate(s.renewal_date, { month: "short", day: "numeric" })}`].filter(Boolean).join(" · ")}
            </span>
          </span>
        </span>
        <span className="flex items-center gap-3">
          <span className="w-[120px]">
            <Bar pct={pct} color={advice.kind === "renew" ? "#7156D9" : advice.kind === "cancel" ? "#F5902A" : "#0DA699"} height={5} />
          </span>
          <span className="text-[12px] text-ink-2">
            {active} of {s.seats_total} seats active
          </span>
        </span>
        <button
          type="button"
          disabled={!canEdit || advice.kind === "renew"}
          onClick={() => onApply(advice)}
          className={`flex w-fit items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold ${chip} ${advice.kind !== "renew" && canEdit ? "hover:brightness-95" : "cursor-default"}`}
        >
          <Icon.Card size={14} />
          {advice.text}
        </button>
      </div>
      <div className="flex flex-col items-end gap-2.5">
        <span className="text-[18px] font-bold text-ink">
          {inr(s.cost)}
          <span className="text-[12px] font-normal text-muted">/{s.billing_cycle === "yearly" ? "yr" : "mo"}</span>
        </span>
        {canEdit && (
          <span className="flex gap-2">
            {advice.kind === "cancel" ? (
              <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" onClick={() => onApply(advice)}>
                Cancel
              </Button>
            ) : (
              <Button className="!h-8 !px-3 !text-[13px]" disabled={busy} onClick={onRenew}>
                {busy ? "…" : "Renew"}
              </Button>
            )}
            <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" onClick={onNegotiate}>
              Negotiate
            </Button>
          </span>
        )}
      </div>
    </div>
  );
}

function MonthCalendar({ subs }: { subs: Subscription[] }) {
  const t = today();
  const [month, setMonth] = useState(new Date(t.getFullYear(), t.getMonth(), 1));
  const [picked, setPicked] = useState<string | null>(null);
  const first = (month.getDay() + 6) % 7; // Monday first
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const byDay = new Map<number, Subscription[]>();
  for (const s of subs) {
    const d = parseDate(s.renewal_date)!;
    if (d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth()) byDay.set(d.getDate(), [...(byDay.get(d.getDate()) ?? []), s]);
  }
  const count = [...byDay.values()].reduce((a, l) => a + l.length, 0);
  const isToday = (d: number) => month.getFullYear() === t.getFullYear() && month.getMonth() === t.getMonth() && d === t.getDate();
  const pickedSubs = picked ? byDay.get(Number(picked)) ?? [] : [];

  function shade(d: number) {
    const l = byDay.get(d);
    if (!l) return "";
    const days = daysUntil(l[0].renewal_date)!;
    if (days < 0) return "bg-ink/8 text-ink-2";
    if (days <= 7) return "bg-[#F5902A]/22 text-[#C75C0A]";
    if (days <= 30) return "bg-violet/18 text-violet";
    return "bg-[#0DA699]/16 text-[#08857A]";
  }

  return (
    <Card>
      <CardHeader
        icon={<Icon.Calendar size={20} />}
        color="coral"
        title={month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        subtitle={`${count} ${count === 1 ? "renewal" : "renewals"} this month`}
        action={
          <span className="flex gap-1.5">
            {[-1, 1].map((dir) => (
              <button
                key={dir}
                type="button"
                aria-label={dir < 0 ? "Previous month" : "Next month"}
                onClick={() => {
                  setPicked(null);
                  setMonth(new Date(month.getFullYear(), month.getMonth() + dir, 1));
                }}
                className="flex size-8 items-center justify-center rounded-[8px] bg-white/80 text-[14px] text-ink hover:bg-white"
              >
                {dir < 0 ? "‹" : "›"}
              </button>
            ))}
          </span>
        }
      />
      <div className="grid grid-cols-7 gap-y-1.5 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="pb-1 text-[11px] text-muted">
            {d}
          </span>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <span key={"e" + i} />
        ))}
        {Array.from({ length: daysIn }, (_, i) => i + 1).map((d) => {
          const has = byDay.has(d);
          return (
            <span key={d} className="flex justify-center">
              <button
                type="button"
                disabled={!has}
                onClick={() => setPicked(picked === String(d) ? null : String(d))}
                title={has ? byDay.get(d)!.map((s) => s.name).join(", ") : undefined}
                className={`flex size-9 items-center justify-center rounded-[10px] text-[14px] transition ${
                  isToday(d) ? "bg-ink font-semibold text-white" : has ? `font-semibold ${shade(d)} hover:ring-2 hover:ring-violet/30` : "text-ink"
                } ${picked === String(d) ? "ring-2 ring-violet" : ""}`}
              >
                {d}
              </button>
            </span>
          );
        })}
      </div>
      {pickedSubs.length > 0 && (
        <ul className="flex flex-col gap-2 rounded-[12px] bg-white/70 p-3">
          {pickedSubs.map((s) => (
            <li key={s.id} className="flex items-center gap-2.5 text-[13px]">
              <VendorMark vendor={s.vendor} name={s.name} size={22} />
              <span className="flex-1 truncate text-ink">{s.name}</span>
              <span className="font-semibold text-ink">{inr(s.cost)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: () => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? "bg-violet" : "bg-ink/15"} disabled:opacity-60`}
    >
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all duration-200 ease-[cubic-bezier(0.3,1.5,0.6,1)] ${on ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

function NegotiateModal({ s, onClose, onToast }: { s: Subscription; onClose: () => void; onToast: (m: string) => void }) {
  const { data } = useWorkspace();
  const used = seatsUsed(s.id, data.assignments);
  const active = used - idleAssignments(s.id, data.assignments).length;
  const advice = renewalAdvice(s, data);
  const ask = advice.kind === "downgrade" ? advice.seats : Math.max(1, active);
  const text = `Hi,

Our ${s.name}${s.plan ? ` (${s.plan})` : ""} plan renews on ${fmtDate(s.renewal_date)} at ${inr(s.cost)} ${s.billing_cycle === "yearly" ? "a year" : "a month"} for ${s.seats_total} seats.

Over the last 30 days only ${active} of those seats were used. Before we renew, we’d like to move to ${ask} seats${s.billing_cycle === "monthly" ? " or a yearly plan" : ""} at a better rate. Could you share your best offer?

Thanks`;
  return (
    <Modal
      open
      onClose={onClose}
      title={`Negotiate ${s.name}`}
      subtitle="Usage-backed talking points to send your account manager."
      width={600}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            icon={<Icon.Copy size={16} />}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                onToast("Copied. Paste it into your email to the vendor.");
                onClose();
              } catch {
                onToast("Copy blocked by the browser. Select the message and copy it by hand.");
              }
            }}
          >
            Copy message
          </Button>
        </>
      }
    >
      <div className="mb-3 grid grid-cols-3 gap-2.5">
        {[
          ["Seats paid", String(s.seats_total)],
          ["Active 30 days", String(active)],
          ["Ask for", `${ask} seats`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-[12px] bg-white/80 px-3 py-2">
            <p className="text-[11px] uppercase tracking-[0.06em] text-muted">{k}</p>
            <p className="text-[16px] font-semibold text-ink">{v}</p>
          </div>
        ))}
      </div>
      <pre className="whitespace-pre-wrap rounded-[14px] bg-white/80 p-4 font-sans text-[14px] leading-6 text-ink">{text}</pre>
    </Modal>
  );
}

function RemindersModal({ open, onClose, onToast }: { open: boolean; onClose: () => void; onToast: (m: string) => void }) {
  const { data, reload, log } = useWorkspace();
  const [days, setDays] = useState(String(data.company.setup.reminder_days ?? 14));
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const { error } = await supabase()
      .from("companies")
      .update({ setup: { ...data.company.setup, reminder_days: Number(days) } })
      .eq("id", data.company.id);
    setBusy(false);
    if (error) return onToast(error.message);
    await log("info", "Renewal reminders updated", `${days} days before`);
    await reload();
    onToast(`You’ll be reminded ${days} days before each renewal`);
    onClose();
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Renewal reminders"
      subtitle="Renewals inside this window show up in the bell for everyone in the workspace."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <Select
        label="Remind us"
        value={days}
        onChange={(e) => setDays(e.target.value)}
        options={["7", "14", "30", "60", "90"].map((d) => ({ value: d, label: `${d} days before renewal` }))}
      />
    </Modal>
  );
}
