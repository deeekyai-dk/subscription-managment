"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Card, CardHeader, Delta, Input, Modal, PageHeader, Toast, ViewAll } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { liveSub } from "@/lib/people";
import { downloadFile, inr, inrShort, monthlyCost, pctChange, seatPrice, spendByMonth, toCSV, toISODate, today } from "@/lib/data";

type Period = 1 | 3 | 12;
const PERIOD_LABEL: Record<Period, string> = { 1: "This month", 3: "This quarter", 12: "This year" };
const COLORS = ["#7156D9", "#FF4F79", "#0DA699", "#F5902A", "#3F83F8", "#C6B8F5", "#EC6A9D", "#8C76DD"];

export default function FinancePage() {
  const { data, isAdmin, reload, log } = useWorkspace();
  const [period, setPeriod] = useState<Period>(1);
  const [editBudget, setEditBudget] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const t = today();
  const fyStart = new Date(t.getMonth() >= 3 ? t.getFullYear() : t.getFullYear() - 1, 3, 1);
  const fyEnd = new Date(fyStart.getFullYear() + 1, 2, 31);
  const fyMonths = (t.getFullYear() - fyStart.getFullYear()) * 12 + t.getMonth() - fyStart.getMonth() + 1;
  const live = data.subscriptions.filter(liveSub);
  const runRate = live.reduce((a, s) => a + monthlyCost(s), 0);
  const budget = data.company.monthly_budget;
  const annual = budget * 12;

  const months = useMemo(() => spendByMonth(data, 7), [data]);
  const fySpend = useMemo(() => spendByMonth(data, fyMonths).reduce((a, m) => a + m.value, 0), [data, fyMonths]);
  const thisMonth = months[months.length - 1]?.value ?? 0;
  const lastMonth = months[months.length - 2]?.value ?? 0;
  const forecast = [1, 2].map((i) => {
    const d = new Date(t.getFullYear(), t.getMonth() + i, 1);
    return { label: d.toLocaleDateString("en-US", { month: "short" }), value: runRate, forecast: true };
  });
  const bars = [...months.slice(1).map((m) => ({ label: m.label, value: m.value, forecast: false })), ...forecast];

  const left = Math.max(0, annual - fySpend);
  const used = annual ? Math.min(100, Math.round((fySpend / annual) * 100)) : 0;
  const runway = runRate ? left / runRate : 0;

  const byTeam = useMemo(() => {
    const team = new Map(data.employees.map((e) => [e.id, e.department || "Other"]));
    const m = new Map<string, number>();
    const add = (k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
    for (const s of live) {
      const seats = data.assignments.filter((a) => a.subscription_id === s.id);
      const price = seatPrice(s);
      for (const a of seats) add(team.get(a.employee_id) ?? "Other", price);
      const free = Math.max(0, s.seats_total - seats.length);
      if (free) add(s.department || "Company-wide", free * price);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [data, live]);

  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of live) m.set(s.category || "Other", (m.get(s.category || "Other") ?? 0) + monthlyCost(s));
    const list = [...m.entries()].sort((a, b) => b[1] - a[1]);
    if (list.length <= 5) return list;
    return [...list.slice(0, 4), ["Other", list.slice(4).reduce((a, [, v]) => a + v, 0)] as [string, number]];
  }, [live]);

  const saved = data.activity.filter((a) => a.kind === "saved" && a.amount && new Date(a.created_at).getFullYear() === t.getFullYear());
  const savedTotal = saved.reduce((a, x) => a + (x.amount ?? 0), 0);

  function statement() {
    const fyInv = data.invoices.filter((i) => i.issued_on >= toISODate(fyStart) && i.issued_on <= toISODate(fyEnd));
    const name = (id: string | null) => data.subscriptions.find((s) => s.id === id)?.name ?? "Other";
    const monthsCsv = toCSV(spendByMonth(data, fyMonths).map((m) => ({ month: m.key, spend: Math.round(m.value), budget: budget || "" })));
    const invCsv = toCSV(fyInv.map((i) => ({ invoice: i.number, app: name(i.subscription_id), issued_on: i.issued_on, due_on: i.due_on, paid_on: i.paid_on, amount: i.amount, status: i.status === "upcoming" ? "due" : i.status })));
    downloadFile(`subnex-statement-FY${fyStart.getFullYear()}-${String(fyStart.getFullYear() + 1).slice(-2)}.csv`, `Monthly spend\n${monthsCsv}\n\nInvoices\n${invCsv}`);
  }

  const fyLabel = `FY ${fyStart.getFullYear()}–${String(fyStart.getFullYear() + 1).slice(-2)}`;
  const scale = (v: number) => v * period;

  return (
    <>
      <PageHeader
        title="Finance"
        subtitle={budget ? `${fyLabel} · ${inrShort(annual)} software budget · ${inrShort(left)} left` : `${fyLabel} · set a budget to track spend against it`}
        actions={
          <>
            <div className="flex rounded-[12px] bg-white/60 p-1">
              {([1, 3, 12] as Period[]).map((p) => (
                <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)} className={`rounded-[9px] px-3 py-1.5 text-[13px] transition ${period === p ? "bg-white font-semibold text-ink shadow-sm" : "text-ink-2"}`}>
                  {PERIOD_LABEL[p]}
                </button>
              ))}
            </div>
            <Button icon={<Icon.Download size={18} />} onClick={statement}>
              Download statement
            </Button>
          </>
        }
      />

      <SampleDataBanner />

      <div className="grid gap-4 xl:grid-cols-[740fr_400fr]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardHeader icon={<Icon.Card size={20} />} title="Spend vs budget" subtitle="Monthly software spend" />
            <span className="flex gap-4 text-[12px] text-ink-2">
              <Legend c="#7156D9" l="Spend" />
              <Legend c="#C9BEF3" l="Forecast" />
              {budget > 0 && <Legend c="#FF4F79" l="Budget" />}
            </span>
          </div>
          <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
            <span>
              <span className="block text-[12px] text-muted">This month</span>
              <span className="flex items-center gap-2">
                <span className="text-[28px] font-bold text-ink">{inr(thisMonth)}</span>
                <Delta value={pctChange(thisMonth, lastMonth)} goodWhenUp={false} />
              </span>
            </span>
            {budget > 0 && (
              <>
                <span>
                  <span className="block text-[12px] text-muted">Budget / month</span>
                  <span className="text-[20px] font-semibold text-ink">{inr(budget)}</span>
                </span>
                <span>
                  <span className="block text-[12px] text-muted">{thisMonth <= budget ? "Under budget" : "Over budget"}</span>
                  <span className={`text-[20px] font-semibold ${thisMonth <= budget ? "text-[#16996A]" : "text-[#DB334D]"}`}>{inr(Math.abs(budget - thisMonth))}</span>
                </span>
              </>
            )}
          </div>
          <BarChart bars={bars} budget={budget} />
        </Card>

        <Card>
          <CardHeader
            icon={<Icon.Chart size={20} />}
            color="teal"
            title="Annual budget"
            subtitle={`Apr ${fyStart.getFullYear()} – Mar ${fyStart.getFullYear() + 1}`}
            action={isAdmin ? <ViewAll onClick={() => setEditBudget(true)}>{budget ? "Edit" : "Set budget"}</ViewAll> : undefined}
          />
          <div className="flex justify-center py-2">
            <Donut
              size={210}
              stroke={26}
              parts={budget ? [{ v: used, c: "url(#budgetGrad)" }, { v: 100 - used, c: "var(--bar-track, #DCD8EC)" }] : [{ v: 100, c: "var(--bar-track, #DCD8EC)" }]}
              grad
              center={
                budget ? (
                  <>
                    <span className="block text-[36px] font-bold leading-10 text-ink">{used}%</span>
                    <span className="text-[14px] text-ink-2">of {inrShort(annual)} used</span>
                  </>
                ) : (
                  <span className="text-[14px] text-ink-2">No budget set</span>
                )
              }
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Spent", inrShort(fySpend), "#7156D9"],
              ["Left", budget ? inrShort(left) : "—", "#0DA699"],
              ["Runway", budget ? `${runway.toFixed(1)} mo` : "—", "#F5902A"],
            ].map(([l, v, c]) => (
              <span key={l}>
                <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
                  <span className="size-2 rounded-full" style={{ background: c }} />
                  {l}
                </span>
                <span className="text-[20px] font-bold text-ink">{v}</span>
              </span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader icon={<Icon.Users size={20} />} color="orange" title="Spend by team" subtitle={`${PERIOD_LABEL[period]} · by who holds the seat`} />
          {byTeam.slice(0, 6).map(([k, v], i) => {
            const total = byTeam.reduce((a, [, x]) => a + x, 0);
            return (
              <div key={k} className="flex flex-col gap-1.5">
                <span className="flex items-baseline justify-between gap-2 text-[14px]">
                  <span className="text-ink">{k}</span>
                  <span>
                    <span className="font-semibold text-ink">{inr(scale(v))}</span> <span className="text-[12px] text-muted">{Math.round((v / total) * 100)}%</span>
                  </span>
                </span>
                <span className="h-1.5 rounded-full bg-[#D8D5E7]">
                  <span className="block h-full rounded-full" style={{ width: `${(v / byTeam[0][1]) * 100}%`, background: COLORS[i % COLORS.length] }} />
                </span>
              </div>
            );
          })}
          {byTeam.length === 0 && <p className="text-[13px] text-muted">No spend yet.</p>}
        </Card>

        <Card>
          <CardHeader icon={<Icon.Ticket size={20} />} color="coral" title="By category" subtitle="Where the money goes" />
          {byCat.length === 0 ? (
            <p className="text-[13px] text-muted">No spend yet.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-5">
              <Donut
                size={140}
                stroke={22}
                parts={byCat.map(([, v], i) => ({ v, c: COLORS[i % COLORS.length] }))}
                center={
                  <>
                    <span className="block text-[18px] font-bold text-ink">{inrShort(scale(runRate))}</span>
                    <span className="text-[11px] text-muted">total</span>
                  </>
                }
              />
              <ul className="flex min-w-[150px] flex-1 flex-col gap-2">
                {byCat.map(([k, v], i) => (
                  <li key={k} className="flex items-center gap-2 text-[13px]">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="flex-1 truncate text-ink-2" title={`${k}: ${inr(scale(v))}`}>
                      {k}
                    </span>
                    <span className="font-semibold text-ink">{Math.round((v / runRate) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <section className="relative flex flex-col gap-3.5 overflow-hidden rounded-[20px] p-5 text-white shadow-[0_12px_24px_-8px_rgba(22,153,106,0.45)] lg:px-6" style={{ background: "linear-gradient(135deg,#1FB97F,#0E8F66)" }}>
          <span className="pointer-events-none absolute -right-10 -top-14 size-[150px] rounded-full bg-white/10" />
          <span className="relative flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-white/92 text-[#16996A]">
              <Icon.Wallet size={20} />
            </span>
            <span>
              <span className="block text-[18px] font-bold">Saved this year</span>
              <span className="block text-[12px] text-white/80">From cancels, downgrades and reclaims</span>
            </span>
          </span>
          <span className="relative text-[32px] font-bold">{inr(savedTotal)}</span>
          {saved.length === 0 ? (
            <span className="relative text-[13px] text-white/85">Fix leaks on the Savings page and they add up here.</span>
          ) : (
            saved.slice(0, 3).map((a) => (
              <span key={a.id} className="relative flex items-center justify-between gap-2 rounded-[12px] bg-white/15 px-3.5 py-2.5 text-[13px]">
                <span className="truncate">{a.title}</span>
                <span className="shrink-0 font-semibold">{inr(a.amount ?? 0)}</span>
              </span>
            ))
          )}
        </section>
      </div>

      <BudgetModal
        open={editBudget}
        current={budget}
        runRate={runRate}
        onClose={() => setEditBudget(false)}
        onSave={async (v) => {
          const { error } = await supabase().from("companies").update({ monthly_budget: v }).eq("id", data.company.id);
          if (error) return setToast(error.message);
          await log("info", "Budget updated", `${inr(v)} a month`);
          await reload();
          setEditBudget(false);
          setToast("Budget saved");
        }}
      />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function Legend({ c, l }: { c: string; l: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2 rounded-full" style={{ background: c }} />
      {l}
    </span>
  );
}

function BarChart({ bars, budget }: { bars: { label: string; value: number; forecast: boolean }[]; budget: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 680;
  const H = 230;
  const padL = 40;
  const padB = 24;
  const top = niceMax(Math.max(budget * 1.15, ...bars.map((b) => b.value), 1));
  // Room above the tallest bar so its value label never gets cut off.
  const padT = 36;
  const y = (v: number) => padT + (1 - v / top) * (H - padB - padT);
  const slot = (W - padL) / bars.length;
  const cur = bars.findIndex((b) => b.forecast) - 1;
  const sel = hover ?? cur;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Monthly spend against budget">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1={padL} x2={W} y1={y(top * f)} y2={y(top * f)} stroke="var(--color-ink)" strokeOpacity={0.07} />
          <text x={0} y={y(top * f) + 4} fontSize={11} fill="var(--color-muted)">
            {inrShort(top * f)}
          </text>
        </g>
      ))}
      {budget > 0 && (
        <g>
          <line x1={padL} x2={W} y1={y(budget)} y2={y(budget)} stroke="#FF4F79" strokeWidth={1.5} strokeDasharray="6 5" />
        </g>
      )}
      {bars.map((b, i) => {
        const x = padL + slot * i + slot * 0.28;
        const w = slot * 0.44;
        const active = i === sel;
        return (
          <g key={b.label + i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={padL + slot * i} y={0} width={slot} height={H} fill="transparent" />
            <rect x={x} y={y(b.value)} width={w} height={Math.max(0, H - padB - y(b.value))} rx={8} fill={b.forecast ? "var(--forecast-bar, #D9D1F6)" : active ? "#7156D9" : "#A796EA"} />
            <text x={x + w / 2} y={H - 6} fontSize={12} textAnchor="middle" fill={active ? "#7156D9" : "#6B6585"} fontWeight={active ? 600 : 400}>
              {b.label}
            </text>
            {active && (
              <g>
                <rect x={x + w / 2 - 34} y={Math.max(2, y(b.value) - 30)} width={68} height={22} rx={6} fill="#1E1A2E" />
                <text x={x + w / 2} y={Math.max(2, y(b.value) - 30) + 15} fontSize={11} textAnchor="middle" fill="#fff" fontWeight={600}>
                  {inrShort(b.value)}
                  {b.forecast ? "*" : ""}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {budget > 0 && (
        // Drawn after the bars, on a small pill, so the bars never cover it.
        <g pointerEvents="none">
          <rect x={padL + 2} y={y(budget) - 19} width={78} height={16} rx={5} fill="var(--color-white)" fillOpacity={0.92} />
          <text x={padL + 8} y={y(budget) - 7} fontSize={11} fill="#DB334D" fontWeight={600}>
            Budget {inrShort(budget)}
          </text>
        </g>
      )}
    </svg>
  );
}

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / p / 0.5) * 0.5 * p;
}

function Donut({ size, stroke, parts, center, grad }: { size: number; stroke: number; parts: { v: number; c: string }[]; center: React.ReactNode; grad?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;
  let off = 0;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute -rotate-90" aria-hidden="true">
        {grad && (
          <defs>
            <linearGradient id="budgetGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#7156D9" />
              <stop offset="1" stopColor="#00DCC5" />
            </linearGradient>
          </defs>
        )}
        {parts.map((p, i) => {
          const len = (p.v / total) * c;
          const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.c} strokeWidth={stroke} strokeDasharray={`${Math.max(0, len - (parts.length > 2 ? 2 : 0))} ${c}`} strokeDashoffset={-off} />;
          off += len;
          return el;
        })}
      </svg>
      <span className="relative text-center">{center}</span>
    </span>
  );
}

function BudgetModal({ open, current, runRate, onClose, onSave }: { open: boolean; current: number; runRate: number; onClose: () => void; onSave: (v: number) => Promise<void> }) {
  const [v, setV] = useState("");
  const [busy, setBusy] = useState(false);
  const n = Number(v.replace(/[^\d.]/g, ""));
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Software budget"
      subtitle={`You spend about ${inr(runRate)} a month right now.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={busy || !n}
            onClick={async () => {
              setBusy(true);
              await onSave(n);
              setBusy(false);
            }}
          >
            {busy ? "Saving…" : "Save budget"}
          </Button>
        </>
      }
    >
      <Input
        label="Monthly budget (₹)"
        inputMode="decimal"
        placeholder={String(current || Math.ceil(runRate / 10000) * 10000)}
        value={v}
        onChange={(e) => setV(e.target.value)}
        hint={n ? `${inr(n * 12)} for the year` : undefined}
        autoFocus
      />
    </Modal>
  );
}
