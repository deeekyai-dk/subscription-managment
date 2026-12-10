"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FitStage } from "@/components/FitStage";
import { Icon } from "@/components/icons";
import { VendorLogo } from "@/components/logos";
import { ACTIVITY, KPIS, QUICK_ACTIONS, RENEWALS, STATUS, TOP_SPEND } from "@/lib/mock";
import { GOALS, ROLES, loadAnswers, type OnboardingAnswers } from "@/lib/onboarding";
import { DEFAULT_SESSION, initials, loadSession, signOut, type AuthSession } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { SpendTrend } from "./SpendTrend";

const NAV = [
  { label: "Home", icon: "Home" as const },
  { label: "Employee", icon: "Users" as const },
  { label: "Subscriptions", icon: "Ticket" as const },
  { label: "Finance", icon: "Wallet" as const },
  { label: "Renewals", icon: "Renew" as const },
  { label: "Assignments", icon: "List" as const },
  { label: "Invoices & Payment", icon: "Invoice" as const },
  { label: "Report", icon: "Report" as const },
  { label: "Settings", icon: "Gear" as const },
];

const panel =
  "rounded-[28px] border border-white/55 bg-gradient-to-b from-white/55 via-white/30 to-[#c9bdf0]/60 shadow-[0_10px_30px_rgba(80,60,160,0.08)]";

function greeting(h: number) {
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function Dashboard() {
  const [answers, setAnswers] = useState<OnboardingAnswers | null>(null);
  const [hello, setHello] = useState("Good afternoon");
  const [navOpen, setNavOpen] = useState(false);
  const [active, setActive] = useState("Home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [session, setSession] = useState<AuthSession>(DEFAULT_SESSION);
  const router = useRouter();

  useEffect(() => {
    // Read client-only values after mount to keep server and client HTML identical.
    setAnswers(loadAnswers());
    setSession(loadSession());
    setHello(greeting(new Date().getHours()));
  }, []);

  const roleTitle = answers ? ROLES.find((r) => r.id === answers.role)?.title : null;
  const goalTitles = answers ? GOALS.filter((g) => answers.goals.includes(g.id)).map((g) => g.title) : [];
  const total = STATUS.active + STATUS.expiring + STATUS.expired;

  /* ---------- building blocks shared by both layouts ---------- */

  const header = (desktop: boolean) => (
    <header
      className={`z-30 flex h-[70px] shrink-0 items-center gap-4 border-b border-white/50 px-4 lg:px-8 ${
        desktop ? "" : "sticky top-0 bg-lavender/85 backdrop-blur-md"
      }`}
    >
      {!desktop && (
        <button type="button" onClick={() => setNavOpen((o) => !o)} aria-label="Toggle navigation">
          <Icon.Menu />
        </button>
      )}
      <Link href="/dashboard" className="w-[190px] shrink-0 text-[26px] font-bold tracking-[0.12em] text-ink">
        SUBNEX
      </Link>
      <label className={`h-10 max-w-[575px] flex-1 items-center gap-3 rounded-xl border border-white/60 bg-white/35 px-3 ${desktop ? "flex" : "hidden md:flex"}`}>
        <Icon.Search size={20} className="text-ink/70" />
        <input
          placeholder="Search subscriptions, employees, apps..."
          className="w-full bg-transparent text-[13px] outline-none placeholder:text-ink/55"
        />
      </label>
      <div className="ml-auto flex items-center gap-5">
        <button type="button" className="relative" aria-label="Notifications">
          <Icon.Bell size={24} />
          <span className="absolute right-0 top-0 size-2 rounded-full bg-violet" />
        </button>
        <div className="relative">
          <button type="button" onClick={() => setMenuOpen((o) => !o)} className="flex items-center gap-2" aria-label="Account" aria-expanded={menuOpen}>
            <span className="flex size-10 items-center justify-center rounded-full bg-violet text-sm font-semibold text-white ring-2 ring-white/70">
              {initials(session.name)}
            </span>
            <Icon.ChevronDown size={18} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-white/80 bg-white/95 p-2 shadow-[0_16px_40px_rgba(23,23,33,0.18)] backdrop-blur">
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold text-ink">{session.name}</p>
                <p className="truncate text-xs text-ink/55">
                  {session.email} · {session.company}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  router.push("/");
                }}
                className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink transition hover:bg-violet/10 hover:text-violet"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );

  const navList = (
    <ul className="flex flex-col gap-2">
      {NAV.map((n) => {
        const Ico = Icon[n.icon];
        const on = active === n.label;
        return (
          <li key={n.label}>
            <button
              type="button"
              onClick={() => {
                setActive(n.label);
                setNavOpen(false);
              }}
              className={`flex w-full items-center gap-4 whitespace-nowrap rounded-xl px-5 py-2.5 text-left text-[15px] transition ${
                on ? "bg-violet/20 font-medium text-ink" : "text-ink/85 hover:bg-white/35"
              }`}
            >
              <Ico size={22} className="shrink-0" />
              {n.label}
            </button>
          </li>
        );
      })}
    </ul>
  );

  const greetingRow = (
    <div className="flex flex-wrap items-start justify-between gap-4 px-1 lg:px-3">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-tight text-ink sm:text-[34px]">{hello}, Adil</h1>
        <p className="mt-1 text-sm text-ink/80">
          Here&apos;s a quick overview of your company&apos;s subscriptions and usage
          {roleTitle ? <span className="text-ink/55"> · tailored for {roleTitle}</span> : null}
        </p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <button type="button" className="flex items-center gap-3 rounded-lg border border-white/60 bg-white/35 px-3 py-2 text-sm">
          <Icon.Calendar size={22} />
          Oct 1, 2026 - Oct 31, 2026
          <Icon.ChevronDown size={18} />
        </button>
        {goalTitles.length > 0 && (
          <div className="flex flex-wrap justify-end gap-1.5">
            {goalTitles.map((g) => (
              <span key={g} className="flex items-center gap-1.5 rounded-full bg-violet py-1 pl-1 pr-3 text-[11px] font-medium text-white">
                <span className="flex size-4 items-center justify-center rounded-full bg-lime text-ink">
                  <Icon.Check size={10} />
                </span>
                {g}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const kpis = (
    <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {KPIS.map((k, i) => {
        const Ico = Icon[k.icon];
        return (
          <div
            key={k.label}
            className={`${panel} animate-rise flex flex-col gap-2.5 px-6 py-5 transition hover:-translate-y-1`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <Ico size={30} className="text-violet" />
            <p className="mt-1.5 text-sm font-semibold text-ink">{k.label}</p>
            <p className="text-[28px] font-medium leading-none text-ink sm:text-[32px]">{k.value}</p>
            <p className="flex items-center gap-2 text-[11px] text-ink/80">
              <span className={`flex items-center gap-1 text-[13px] font-medium ${k.up ? "text-emerald-600" : "text-orange-500"}`}>
                {k.up ? <Icon.ArrowUp size={14} /> : <Icon.ArrowDown size={14} />}
                {k.delta}
              </span>
              vs. last month
            </p>
          </div>
        );
      })}
    </section>
  );

  const statusAndTrend = (fill: boolean) => (
    <div className={`flex min-w-0 flex-col gap-4 px-1 ${fill ? "min-h-0" : ""}`}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold tracking-[0.18em]">{total} SUBSCRIPTIONS</p>
        <button type="button" className="flex items-center gap-1 text-[13px] font-medium text-violet">
          Manage <Icon.ChevronRight size={14} />
        </button>
      </div>
      <div className="flex h-2 gap-1">
        <div className="animate-grow-x rounded-full bg-lime" style={{ flex: STATUS.active }} />
        <div className="animate-grow-x rounded-full bg-[#19d3d3]" style={{ flex: STATUS.expiring, animationDelay: "120ms" }} />
        <div className="animate-grow-x rounded-full bg-[#ff4d6d]" style={{ flex: STATUS.expired, animationDelay: "240ms" }} />
      </div>
      <div className="flex flex-wrap gap-x-20 gap-y-2 text-[13px]">
        <Legend color="bg-lime" n={STATUS.active} label="Active" />
        <Legend color="bg-[#19d3d3]" n={STATUS.expiring} label="Expiring" />
        <Legend color="bg-[#ff4d6d]" n={STATUS.expired} label="Expired" />
      </div>
      <SpendTrend fill={fill} />
    </div>
  );

  const topSpend = (fill: boolean) => (
    <div className={`${panel} flex flex-col p-6 ${fill ? "min-h-0" : ""}`}>
      <h2 className="text-2xl font-semibold text-ink">Top spend applications</h2>
      <ul className={`mt-5 flex flex-col ${fill ? "flex-1 justify-around" : "gap-4"}`}>
        {TOP_SPEND.map((t, i) => (
          <li key={t.name} className="flex items-start gap-3">
            <VendorLogo vendor={t.vendor} size={26} />
            <div className="flex-1">
              <div className="flex items-center text-[13px]">
                <span className="flex-1 font-medium">{t.name}</span>
                <span className="w-24">{t.amount}</span>
                <span className="w-10 text-right">{t.pct}%</span>
              </div>
              <div className="mt-1.5 h-1 rounded-full bg-white/50">
                <div
                  className="animate-grow-x h-full rounded-full bg-[#b58cf5]"
                  style={{ width: `${(t.pct / 28) * 80}%`, animationDelay: `${i * 80}ms` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  const renewals = (fill: boolean) => (
    <div className={`${panel} flex flex-col overflow-x-auto px-7 py-6 ${fill ? "min-h-0" : ""}`}>
      <h2 className="text-2xl font-semibold text-ink">Upcoming Renewals</h2>
      <table className={`mt-4 w-full min-w-[520px] text-left text-[13px] ${fill ? "flex-1" : ""}`}>
        <thead className="text-ink/75">
          <tr>
            <th className="pb-2 font-medium">Subscription</th>
            <th className="pb-2 font-medium">Vendor</th>
            <th className="pb-2 font-medium">Renewal date</th>
            <th className="pb-2 font-medium">Est. cost</th>
            <th className="pb-2 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {RENEWALS.map((r) => (
            <tr key={r.name} className="border-t border-white/40 transition hover:bg-white/25">
              <td className="py-3">
                <span className="flex items-center gap-2.5">
                  <VendorLogo vendor={r.vendor} size={20} />
                  {r.name}
                </span>
              </td>
              <td>{r.company}</td>
              <td>{r.date}</td>
              <td>{r.cost}</td>
              <td>
                <span
                  className={`rounded px-1.5 py-1 text-xs font-medium ${
                    r.days <= 7 ? "bg-orange-200/80 text-orange-700" : "bg-blue-200/60 text-blue-700"
                  }`}
                >
                  in {r.days} days
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const activity = (fill: boolean) => (
    <div className={`${panel} flex flex-col p-6 ${fill ? "min-h-0" : ""}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-ink">Recent Activity</h2>
        <button type="button" className="flex items-center gap-1 text-[11px] text-blue-600">
          view all <Icon.ArrowRight size={12} />
        </button>
      </div>
      <ul className={`mt-4 flex flex-col ${fill ? "flex-1 justify-between" : "gap-4"}`}>
        {ACTIVITY.map((a, i) => (
          <li key={i} className="flex items-center gap-2.5">
            <ActivityDot kind={a.kind} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{a.title}</p>
              <p className="truncate text-[10px] text-ink/70">{a.detail}</p>
            </div>
            <span className="shrink-0 text-[10px] text-ink/70">{a.ago}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const quickActions = (fill: boolean) => (
    <div className={`${panel} flex flex-col p-6 ${fill ? "min-h-0" : ""}`}>
      <h2 className="text-xl font-semibold text-ink">Quick Actions</h2>
      <div className={`mt-5 flex flex-col ${fill ? "flex-1 justify-between" : "gap-3"}`}>
        {QUICK_ACTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="flex items-center justify-between rounded-lg border border-ink/60 px-3 py-3 text-xs transition hover:border-violet hover:bg-white/40 hover:text-violet"
          >
            {q}
            <Icon.ChevronRight size={18} />
          </button>
        ))}
      </div>
    </div>
  );

  const comingSoon = active !== "Home" && <ComingSoon name={active} onBack={() => setActive("Home")} />;

  /* ---------- desktop: fixed canvas that fills the window ---------- */

  const desktop = (
    <div className="flex h-full flex-col text-ink-2">
      {header(true)}
      <div className="flex min-h-0 flex-1">
        <nav className="w-[226px] shrink-0 border-r border-white/50 px-3 py-7">{navList}</nav>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-5 px-6 py-5">
          {comingSoon || (
            <>
              {greetingRow}
              {kpis}
              <div className="grid min-h-0 flex-1 grid-rows-[1.08fr_1fr] gap-5">
                <section className="grid min-h-0 grid-cols-[1fr_408px] gap-5">
                  {statusAndTrend(true)}
                  {topSpend(true)}
                </section>
                <section className="grid min-h-0 grid-cols-[1fr_284px_252px] gap-5">
                  {renewals(true)}
                  {activity(true)}
                  {quickActions(true)}
                </section>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );

  /* ---------- small screens: stacked, scrolling layout ---------- */

  const mobile = (
    <div className="min-h-screen bg-lavender text-ink-2">
      {header(false)}
      <div className="flex">
        <nav
          className={`fixed inset-y-[70px] left-0 z-20 w-[226px] shrink-0 border-r border-white/50 bg-lavender px-3 py-7 transition-transform ${
            navOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {navList}
        </nav>
        <main className="min-w-0 flex-1 px-4 py-6">
          {comingSoon || (
            <div className="flex flex-col gap-5">
              {greetingRow}
              {kpis}
              {statusAndTrend(false)}
              {topSpend(false)}
              {renewals(false)}
              {activity(false)}
              {quickActions(false)}
            </div>
          )}
        </main>
      </div>
    </div>
  );

  return (
    <FitStage mobile={mobile} designH={1024} minDesignW={1360}>
      {desktop}
    </FitStage>
  );
}

function Legend({ color, n, label }: { color: string; n: number; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`size-1.5 rounded-full ${color}`} />
      <b className="font-semibold">{n}</b> {label}
    </span>
  );
}

function ActivityDot({ kind }: { kind: "add" | "done" | "remove" | "fail" }) {
  const map = {
    add: { bg: "bg-emerald-400", icon: <Icon.Plus size={16} /> },
    done: { bg: "bg-blue-500", icon: <Icon.Check size={14} /> },
    remove: { bg: "bg-rose-500", icon: <Icon.Minus size={16} /> },
    fail: { bg: "bg-rose-500", icon: <Icon.Alert size={14} /> },
  }[kind];
  return (
    <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-ink ${map.bg}`}>{map.icon}</span>
  );
}

function ComingSoon({ name, onBack }: { name: string; onBack: () => void }) {
  return (
    <div className="mx-auto mt-16 flex max-w-md flex-col items-center gap-4 text-center">
      <h1 className="text-3xl font-semibold text-ink">{name}</h1>
      <p className="text-ink/70">This screen is designed in Figma and will be built next.</p>
      <button type="button" onClick={onBack} className="rounded-xl bg-violet px-5 py-3 text-sm font-medium text-white">
        Back to overview
      </button>
    </div>
  );
}
