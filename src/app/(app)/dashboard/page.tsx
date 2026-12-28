"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Icon } from "@/components/icons";
import { Bar, Card, CardHeader, EmptyState, KpiCard, Select, StatusPill, ViewAll } from "@/components/app/ui";
import { SpendChart } from "@/components/app/SpendChart";
import { SampleDataBanner } from "@/components/app/SampleData";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import {
  daysUntil, fmtDate, inr, kpiSeries, monthlyCost, pctChange, spendByMonth, subState, timeAgo, today,
} from "@/lib/data";

function greeting(h: number) {
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const ACTIVITY_STYLE: Record<string, { bg: string; icon: keyof typeof Icon }> = {
  add: { bg: "linear-gradient(135deg,#8B6FF0,#6A4FD6)", icon: "Box" },
  done: { bg: "linear-gradient(135deg,#2DD4BF,#0DA699)", icon: "Renew" },
  remove: { bg: "linear-gradient(135deg,#FF8A8A,#F0566E)", icon: "Minus" },
  fail: { bg: "linear-gradient(135deg,#FDB35A,#F5902A)", icon: "Card" },
  info: { bg: "linear-gradient(135deg,#7CB6FF,#3F83F8)", icon: "Info" },
  saved: { bg: "linear-gradient(135deg,#4ADE80,#16996A)", icon: "Check" },
};

/** How many rows of `rowHeight` fit in the element (after `reserved` px), so lists show whole rows only. */
function useFitRows(ref: RefObject<HTMLElement | null>, rowHeight: number, reserved: number, max: number) {
  const [n, setN] = useState(max);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const fits = window.matchMedia("(min-width: 1024px)").matches;
      setN(fits ? Math.max(1, Math.min(max, Math.floor((el.clientHeight - reserved) / rowHeight))) : max);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, rowHeight, reserved, max]);
  return n;
}

const TEAM_COLORS = ["#7156D9", "#A68AF8", "#00DCC5", "#F5902A"];

export default function DashboardPage() {
  const { me, data } = useWorkspace();
  const [hello, setHello] = useState("Hello");
  const [range, setRange] = useState("6");
  const renewBox = useRef<HTMLDivElement>(null);
  const renewRows = useFitRows(renewBox, 45, 26, 6);
  useEffect(() => setHello(greeting(new Date().getHours())), []);

  const m = useMemo(() => {
    const t = today();
    const monthStart = new Date(t.getFullYear(), t.getMonth(), 1);
    const live = data.subscriptions.filter((s) => s.status !== "cancelled");
    const states = live.map(subState);
    const active = states.filter((s) => s === "active").length;
    const expiring = states.filter((s) => s === "expiring").length;
    const expired = states.filter((s) => s === "expired").length;
    const subsBefore = live.filter((s) => new Date(s.created_at) < monthStart).length;
    const people = data.employees.filter((e) => e.status !== "left");
    const peopleBefore = people.filter((e) => new Date(e.created_at) < monthStart).length;
    const spend = live.filter((s) => subState(s) !== "expired").reduce((a, s) => a + monthlyCost(s), 0);
    const trend = spendByMonth(data, 6);
    const seats = live.reduce((a, s) => a + s.seats_total, 0);
    const used = data.assignments.length;
    const util = seats ? Math.round((used / seats) * 100) : 0;
    const renewSoon = live
      .filter((s) => (daysUntil(s.renewal_date) ?? -1) >= 0)
      .sort((a, b) => (a.renewal_date ?? "").localeCompare(b.renewal_date ?? ""));
    const top = [...live].sort((a, b) => monthlyCost(b) - monthlyCost(a)).slice(0, 5);
    const teams = new Set(live.map((s) => s.department).filter(Boolean)).size;
    const nextMonth = new Date(t.getFullYear(), t.getMonth() + 1, 1);
    const dueNextMonth = renewSoon.filter((s) => {
      const d = new Date(s.renewal_date!);
      return d.getMonth() === nextMonth.getMonth() && d.getFullYear() === nextMonth.getFullYear();
    }).length;
    const series = kpiSeries(data);
    const within = (n: number) => renewSoon.filter((s) => (daysUntil(s.renewal_date) ?? 99999) <= n);
    const due30 = within(30);
    const due90 = within(90);
    const renewSum = {
      d30: due30.reduce((a, s) => a + s.cost, 0),
      n30: due30.length,
      d90: due90.reduce((a, s) => a + s.cost, 0),
      n90: due90.length,
      auto: renewSoon.filter((s) => s.auto_renew).length,
    };
    const byTeamMap = new Map<string, number>();
    for (const s of live) if (subState(s) !== "expired") byTeamMap.set(s.department || "Other", (byTeamMap.get(s.department || "Other") ?? 0) + monthlyCost(s));
    const byTeam = [...byTeamMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { byTeam, renewSum, series, live, active, expiring, expired, subsBefore, people, peopleBefore, spend, trend, util, used, seats, renewSoon, top, teams, dueNextMonth, nextMonth };
  }, [data]);

  const trendPoints = useMemo(() => spendByMonth(data, Number(range)).map((p) => ({ label: p.label, value: p.value })), [data, range]);
  const lastTwo = m.trend.slice(-2).map((p) => p.value);
  const total = m.active + m.expiring + m.expired || 1;
  const t = today();
  // When there is little data the bottom row shrinks to its tallest card, and the charts above take the space.
  const teamPanel = m.top.length > 0 && m.top.length <= 3 && m.byTeam.length > 0;
  const showRenewSummary = m.renewSoon.length > 0 && m.renewSoon.length <= 3;
  const renewH = m.renewSoon.length === 0 ? 112 : 26 + Math.min(m.renewSoon.length, 6) * 45 + (showRenewSummary ? 74 : 0);
  const actN = Math.min(data.activity.length, 8);
  const actH = actN === 0 ? 112 : actN * 36 + (actN - 1) * 12;
  const bottomH = 90 + Math.max(renewH, actH, 152);
  const monthRange = `${new Date(t.getFullYear(), t.getMonth(), 1).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} - ${new Date(t.getFullYear(), t.getMonth() + 1, 0).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;

  return (
    /* On laptop and desktop screens the dashboard is exactly one screen tall: the two card rows share
       the height left under the KPIs, and lists show as many whole rows as fit. */
    <div
      className="flex flex-col gap-4 lg:h-[calc(100dvh/var(--appz,1)-116px)] lg:min-h-[640px]"
      style={{ ["--bn" as string]: data.subscriptions.length === 0 ? "76px" : "0px", ["--bh" as string]: `${bottomH}px` }}
    >
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold leading-9 text-ink lg:text-[28px]">
            {hello}, {me.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-[14px] text-ink-2">
            {m.live.length === 0
              ? "Add your subscriptions to see spend, renewals and savings here."
              : `${m.expiring} ${m.expiring === 1 ? "subscription expires" : "subscriptions expire"} soon and ${m.dueNextMonth} ${m.dueNextMonth === 1 ? "renewal is" : "renewals are"} due in ${m.nextMonth.toLocaleDateString("en-US", { month: "long" })}.`}
          </p>
        </div>
        <span className="flex h-9 items-center gap-2 rounded-[8px] bg-[#4B3274]/10 pl-2 pr-3 text-[13px] text-ink">
          <Icon.Calendar size={20} /> {monthRange}
        </span>
      </div>

      <SampleDataBanner compact />

      <div className="grid shrink-0 grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <KpiCard hero label="Total subscriptions" value={m.live.length} delta={pctChange(m.live.length, m.subsBefore)} icon={<Icon.Ticket size={20} />} spark={m.series.subscriptions} />
        <KpiCard
          label="Active employees"
          value={m.people.length}
          delta={pctChange(m.people.length, m.peopleBefore)}
          icon={<Icon.Users size={20} className="text-[#0DA699]" />}
          iconBg="rgba(0,168,153,0.14)"
          spark={m.series.employees}
          sparkColor="#16996A"
        />
        <KpiCard
          label="Expiring soon"
          value={m.expiring}
          foot="in the next 30 days"
          icon={<Icon.Calendar size={20} className="text-[#DB334D]" />}
          iconBg="rgba(219,51,77,0.14)"
          spark={m.series.expiring}
          sparkColor="#DB334D"
        />
        <KpiCard
          label="Total spend"
          value={inr(m.spend)}
          delta={pctChange(lastTwo[1] ?? 0, lastTwo[0] ?? 0)}
          goodWhenUp={false}
          foot="per month"
          icon={<Icon.Rupee size={20} className="text-[#EC6A9D]" />}
          iconBg="rgba(236,106,157,0.14)"
          spark={m.trend.map((p) => p.value)}
          sparkColor="#EC6A9D"
        />
        <KpiCard
          label="License utilization"
          value={`${m.util}%`}
          foot={`${m.used} of ${m.seats} seats used`}
          icon={<Icon.Gauge size={20} className="text-violet" />}
          iconBg="rgba(113,86,217,0.14)"
          spark={m.series.utilization}
          sparkColor="#16996A"
        />
      </div>

      <div className="grid gap-4 lg:min-h-[210px] lg:flex-1 lg:grid-cols-[742fr_400fr]">
        <Card className="lg:min-h-0 lg:overflow-hidden">
          <CardHeader
            icon={<Icon.Pie size={20} />}
            title="Subscription health"
            subtitle={`${m.live.length} subscriptions across ${m.teams || 1} ${m.teams === 1 ? "team" : "teams"}`}
            action={<ViewAll href="/subscriptions">Manage</ViewAll>}
          />
          <div className="flex h-2.5 shrink-0 gap-1.5 overflow-hidden rounded-full">
            {m.live.length === 0 ? (
              <span className="flex-1 rounded-full bg-[#D8D5E7]" />
            ) : (
              <>
                {m.active > 0 && <span className="rounded-full bg-lime" style={{ flex: m.active / total }} />}
                {m.expiring > 0 && <span className="rounded-full bg-[#00DCC5]" style={{ flex: m.expiring / total }} />}
                {m.expired > 0 && <span className="rounded-full bg-[#FF4F79]" style={{ flex: m.expired / total }} />}
              </>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 text-[14px] text-ink-2">
            {[
              ["#C6FF00", m.active, "Active"],
              ["#00DCC5", m.expiring, "Expiring"],
              ["#FF4F79", m.expired, "Expired"],
            ].map(([c, n, l]) => (
              <span key={l as string} className="flex items-center gap-2">
                <span className="size-2 rounded-full ring-1 ring-ink/10" style={{ background: c as string }} />
                <b className="font-semibold text-ink">{n}</b> {l}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-3">
            <p className="text-[14px] font-semibold text-ink">Spend trend</p>
            <Select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              aria-label="Spend trend range"
              options={[
                { value: "3", label: "Last 3 months" },
                { value: "6", label: "Last 6 months" },
                { value: "12", label: "Last 12 months" },
              ]}
              className="!h-8 !rounded-[8px] !text-[12px]"
            />
            </span>
          </div>
          <SpendChart points={trendPoints} fill />
        </Card>

        <Card className="lg:min-h-0 lg:overflow-hidden">
          <CardHeader
            icon={<Icon.Chart size={20} />}
            color="pink"
            title="Top spend applications"
            subtitle="Share of total spend this month"
            action={<ViewAll href="/finance" />}
          />
          {m.top.length === 0 ? (
            <EmptyState compact icon={<Icon.Chart size={22} />} title="No spend yet" text="Your most expensive apps show up here." />
          ) : (
            <ul className={teamPanel ? "flex shrink-0 flex-col gap-3" : "fit-list gap-3"}>
              {m.top.map((s) => {
                const pct = m.spend ? Math.round((monthlyCost(s) / m.spend) * 100) : 0;
                return (
                  <li key={s.id}>
                    <Link href={`/subscriptions?open=${s.id}`} className="flex items-center gap-3 rounded-[10px] hover:bg-white/40">
                      <VendorMark vendor={s.vendor} name={s.name} size={32} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="flex items-center gap-2">
                          <span className="flex-1 truncate text-[14px] font-medium text-ink">{s.name}</span>
                          <span className="text-[14px] font-semibold text-ink">{inr(monthlyCost(s))}</span>
                          <span className="w-9 text-right text-[12px] text-muted">{pct}%</span>
                        </span>
                        <Bar pct={(monthlyCost(s) / Math.max(1, monthlyCost(m.top[0]))) * 100} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {teamPanel && (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] bg-violet/6 px-3 py-2.5">
              <p className="mb-1.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
                <span>Spend by team</span>
                <span className="normal-case tracking-normal text-ink-2">{inr(m.spend)}/mo</span>
              </p>
              <div className="mb-1.5 flex h-2 shrink-0 overflow-hidden rounded-full bg-[var(--bar-track,#D8D5E7)]">
                {m.byTeam.map(([team, v], i) => (
                  <span key={team} style={{ width: `${(v / Math.max(1, m.spend)) * 100}%`, background: TEAM_COLORS[i] }} />
                ))}
              </div>
              <ul className="grid min-h-0 flex-1 grid-cols-2 content-evenly gap-x-5 [@media(min-height:800px)]:grid-cols-1">
                {m.byTeam.map(([team, v], i) => (
                  <li key={team} className="flex min-w-0 items-center gap-2 text-[12px] leading-5">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: TEAM_COLORS[i] }} />
                    <span className="flex-1 truncate text-ink-2">{team}</span>
                    <span className="text-ink-2">{inr(v)}</span>
                    <span className="w-9 text-right font-semibold text-ink">{m.spend ? Math.round((v / m.spend) * 100) : 0}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:h-[min(clamp(256px,calc(100dvh/var(--appz,1)-644px-var(--bn,0px)),330px),var(--bh,330px))] lg:shrink-0 lg:grid-cols-[520fr_330fr_276fr]">
        <Card className="lg:min-h-0 lg:overflow-hidden">
          <CardHeader icon={<Icon.Calendar size={20} />} color="orange" title="Upcoming renewals" action={<ViewAll href="/renewals" />} />
          {m.renewSoon.length === 0 ? (
            <EmptyState compact icon={<Icon.Calendar size={22} />} title="No upcoming renewals" text="Add renewal dates to your subscriptions to get reminders." />
          ) : (
            <div ref={renewBox} className="overflow-x-auto lg:min-h-0 lg:flex-1 lg:overflow-hidden">
              <table className="w-full min-w-[460px]">
                <thead>
                  <tr className="text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
                    <th className="pb-2 font-medium">Subscription</th>
                    <th className="pb-2 font-medium">Renewal date</th>
                    <th className="pb-2 font-medium">Est. cost</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {m.renewSoon.slice(0, renewRows).map((s) => {
                    const d = daysUntil(s.renewal_date)!;
                    return (
                      <tr key={s.id}>
                        <td className="py-2.5">
                          <span className="flex items-center gap-2.5 text-[14px] font-medium text-ink">
                            <VendorMark vendor={s.vendor} name={s.name} size={22} />
                            <span className="truncate">{s.name}</span>
                          </span>
                        </td>
                        <td className="py-2.5 text-[14px] text-ink-2">{fmtDate(s.renewal_date)}</td>
                        <td className="py-2.5 text-[14px] font-medium text-ink">{inr(s.cost)}</td>
                        <td className="py-2.5">
                          <StatusPill tone={d <= 7 ? "orange" : "violet"}>{d === 0 ? "today" : `in ${d} ${d === 1 ? "day" : "days"}`}</StatusPill>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {showRenewSummary && (
            <div className="mt-auto grid shrink-0 grid-cols-3 divide-x divide-ink/8 rounded-[12px] bg-violet/6 py-2.5">
              {[
                [`Next 30 days · ${m.renewSum.n30}`, inr(m.renewSum.d30)],
                [`Next 90 days · ${m.renewSum.n90}`, inr(m.renewSum.d90)],
                ["Auto-renew on", `${m.renewSum.auto} of ${m.renewSoon.length}`],
              ].map(([k, v]) => (
                <div key={k} className="min-w-0 px-3">
                  <p className="truncate text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{k}</p>
                  <p className="truncate text-[15px] font-semibold text-ink">{v}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:min-h-0 lg:overflow-hidden">
          <CardHeader icon={<Icon.Activity size={20} />} color="teal" title="Recent activity" action={<ViewAll href="/reports" />} />
          {data.activity.length === 0 ? (
            <EmptyState compact icon={<Icon.Activity size={22} />} title="Nothing yet" text="Changes your team makes show up here." />
          ) : (
            <ul className="fit-list gap-3">
              {data.activity.slice(0, 8).map((a) => {
                const st = ACTIVITY_STYLE[a.kind] ?? ACTIVITY_STYLE.info;
                const Ico = Icon[st.icon] as (p: { size?: number }) => React.ReactElement;
                return (
                  <li key={a.id} className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-white" style={{ background: st.bg }}>
                      <Ico size={18} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[14px] font-semibold text-ink">{a.title}</span>
                      <span className="truncate text-[12px] text-muted">{a.detail}</span>
                    </span>
                    <span className="shrink-0 text-[12px] text-muted">{timeAgo(a.created_at)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="lg:min-h-0 lg:overflow-hidden">
          <CardHeader icon={<Icon.Bolt size={20} />} color="blue" title="Quick actions" />
          <div className="flex flex-col gap-2.5 lg:min-h-0 lg:flex-1 lg:gap-2">
            {[
              { href: "/assignments?assign=1", label: "Assign subscription", icon: <Icon.Plus size={16} />, primary: true },
              { href: "/renewals", label: "Renew subscription", icon: <Icon.Renew size={16} /> },
              { href: "/employees?new=1", label: "Add employee", icon: <Icon.UserPlus size={16} /> },
              { href: "/reports", label: "Export report", icon: <Icon.Download size={16} /> },
            ].map((q) => (
              <Link
                key={q.label}
                href={q.href}
                className={`flex h-11 shrink items-center gap-3 rounded-[12px] px-3.5 lg:h-auto lg:min-h-8 lg:max-h-12 lg:flex-1 text-[14px] font-medium transition ${
                  q.primary
                    ? "bg-violet text-white shadow-[0_6px_16px_-4px_rgba(113,86,217,0.45)] hover:bg-[#6247cc]"
                    : "border border-white bg-white/75 text-ink hover:bg-white"
                }`}
              >
                <span className={`flex size-6 items-center justify-center rounded-[7px] ${q.primary ? "bg-white/20" : "bg-violet/10 text-violet"}`}>{q.icon}</span>
                <span className="flex-1 truncate whitespace-nowrap">{q.label}</span>
                <Icon.ChevronRight size={16} />
              </Link>
            ))}
          </div>
          <p className="mt-auto shrink-0 text-[12px] text-muted lg:hidden">
            {m.seats - m.used > 0 ? `${m.seats - m.used} seats are free to assign.` : "All seats are in use."}
          </p>
        </Card>
      </div>
    </div>
  );
}

