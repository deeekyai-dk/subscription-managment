"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Icon, Sparkle } from "@/components/icons";
import { GOALS, type CategoryId, type OnboardingAnswers, type RoleId, type TeamSizeId } from "@/lib/onboarding";

const STEP_LABELS = ["Your role", "Team size", "Subscriptions", "Your goal"];

const SPARKLES = [
  { left: 400, top: 60, size: 14, color: "#c6ff00", delay: 0 },
  { left: 300, top: 250, size: 9, color: "#fff", delay: 0.6 },
  { left: 440, top: 300, size: 7, color: "#fff", delay: 1.2 },
  { left: 30, top: 330, size: 10, color: "#c6ff00", delay: 0.3 },
  { left: 420, top: 760, size: 12, color: "#fff", delay: 0.9 },
  { left: 230, top: 900, size: 8, color: "#fff", delay: 1.5 },
  { left: 90, top: 770, size: 7, color: "#c6ff00", delay: 2.1 },
  { left: 360, top: 880, size: 9, color: "#fff", delay: 1.8 },
];

export function OnboardingSidebar({
  desktop,
  step,
  answers,
  onRoleTab,
}: {
  desktop: boolean;
  step: number;
  answers: OnboardingAnswers;
  onRoleTab: (role: RoleId) => void;
}) {
  return (
    <aside className={`relative flex shrink-0 flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-b from-violet-deep to-violet text-white ${desktop ? "h-full w-[580px] gap-8 px-11 py-10" : "gap-8 p-7 sm:p-11"}`}>
      {/* Glows */}
      <div className="animate-float-glow pointer-events-none absolute -left-[180px] top-[620px] size-[480px] rounded-full bg-[radial-gradient(circle,rgba(150,120,255,0.55),transparent_65%)] blur-2xl" />
      <div
        className="animate-float-glow pointer-events-none absolute left-[240px] -top-[110px] size-[300px] rounded-full bg-[radial-gradient(circle,rgba(230,222,255,0.35),transparent_65%)] blur-2xl"
        style={{ animationDelay: "-4s" }}
      />
      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className={`animate-twinkle pointer-events-none absolute ${desktop ? "" : "hidden"}`}
          style={{ left: s.left, top: s.top, animationDelay: `${s.delay}s` }}
        >
          <Sparkle size={s.size} color={s.color} />
        </span>
      ))}

      <div className={`relative flex flex-col ${desktop ? "gap-9" : "gap-6 sm:gap-9"}`}>
        <p className={`font-semibold tracking-[0.16em] ${desktop ? "text-[28px]" : "text-[24px] sm:text-[28px]"}`}>SUBNEX</p>
        <div className="flex flex-col gap-3">
          <h2 className={desktop ? "text-[36px] font-semibold leading-[46px]" : "text-[28px] font-semibold leading-tight sm:text-[36px] sm:leading-[46px]"}>
            Let&apos;s set up your workspace
          </h2>
          <p className="text-[15px] leading-6 text-white/80">
            Answer 4 quick questions so Subnex can tailor your dashboard.
          </p>
        </div>
      </div>

      {desktop && (
        <ScaledPreview>
          <div key={step} className="animate-rise h-full">
            {step === 0 && <RolePreview role={answers.role} onRoleTab={onRoleTab} />}
            {step === 1 && <SeatsPreview size={answers.teamSize} />}
            {step === 2 && <SubscriptionsPreview categories={answers.categories} />}
            {step === 3 && <GoalsPreview goals={answers.goals} />}
          </div>
        </ScaledPreview>
      )}

      {desktop && (
      <ol className="relative grid grid-cols-2 gap-x-6 gap-y-4">
        {STEP_LABELS.map((label, i) => {
          const state = i < step ? "done" : i === step ? "current" : "upcoming";
          return (
            <li key={label} className="flex items-center gap-4">
              <span
                className={`flex size-9 items-center justify-center rounded-full text-sm transition-all duration-300 ${
                  state === "current"
                    ? "bg-lime font-semibold text-ink"
                    : state === "done"
                      ? "bg-white/25 text-white"
                      : "border-[1.5px] border-white/45 font-medium text-white/70"
                }`}
              >
                {state === "done" ? <Icon.Check size={14} /> : i + 1}
              </span>
              <span
                className={`text-base ${
                  state === "current" ? "font-semibold text-white" : state === "done" ? "font-medium text-white/80" : "font-medium text-white/60"
                }`}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
      )}

      {!desktop && (
      <div className="relative flex items-center gap-2">
        {STEP_LABELS.map((l, i) => (
          <span key={l} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-lime" : "bg-white/25"}`} />
        ))}
      </div>
      )}

      {desktop && (
        <p className="relative text-[13px] leading-5 text-white/70">
          Takes less than a minute. You can change these later in Settings.
        </p>
      )}
    </aside>
  );
}

/* ---------- Preview frame ---------- */

const PREVIEW_W = 392;
const PREVIEW_H = 340;

/**
 * The previews are laid out at their Figma size (392×340). This frame fills the free
 * space in the panel and scales the preview up to match, so text, cards and animations
 * all grow together instead of leaving empty space.
 */
function ScaledPreview({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      // offsetWidth/Height are unaffected by the page-level fit transform.
      const s = Math.min(el.offsetWidth / PREVIEW_W, el.offsetHeight / PREVIEW_H);
      if (s > 0) setScale(Math.min(1.6, s));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="relative flex min-h-[300px] flex-1 items-center justify-center">
      <div
        className="relative shrink-0 overflow-hidden rounded-[24px] border border-white/22 bg-white/10 shadow-[0_16px_40px_rgba(20,10,64,0.25)] backdrop-blur-[10px]"
        style={{ width: PREVIEW_W * scale, height: PREVIEW_H * scale }}
      >
        <div className="origin-top-left" style={{ width: PREVIEW_W, height: PREVIEW_H, transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ---------- Step 1: role preview ---------- */

const ROLE_TAB: Record<RoleId, 0 | 1 | 2> = { admin: 0, ops: 0, founder: 0, finance: 1, employee: 2 };
const TAB_ROLE: RoleId[] = ["admin", "finance", "employee"];

function PreviewLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] font-semibold tracking-[0.12em] text-white/60">{children}</p>;
}

function Pill({ children, lime }: { children: React.ReactNode; lime?: boolean }) {
  return (
    <span className={`rounded-[10px] px-2.5 py-1 text-[10px] font-medium ${lime ? "bg-lime text-ink-2" : "bg-mist text-violet"}`}>
      {children}
    </span>
  );
}

function AppTile({ letter, bg, dark }: { letter: string; bg: string; dark?: boolean }) {
  return (
    <span
      className={`flex size-8 shrink-0 items-center justify-center rounded-[9px] text-[13px] font-semibold ${dark ? "text-ink-2" : "text-white"}`}
      style={{ background: bg }}
    >
      {letter}
    </span>
  );
}

function RolePreview({ role, onRoleTab }: { role: RoleId; onRoleTab: (r: RoleId) => void }) {
  const tab = ROLE_TAB[role];
  return (
    <div className="flex h-full flex-col gap-4 p-[18px]">
      <div className="flex items-center justify-between">
        <PreviewLabel>PREVIEW YOUR DASHBOARD</PreviewLabel>
        <span className="animate-pulse-dot size-2 rounded-full bg-lime" />
      </div>
      <div className="relative grid h-10 grid-cols-3 rounded-[20px] bg-white/10 p-1">
        <span
          className="absolute top-1 h-8 w-[calc((100%-8px)/3)] rounded-2xl border border-white/55 bg-white/24 transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          style={{ left: 4, transform: `translateX(${tab * 100}%)` }}
        />
        {["Admin", "Finance", "Employee"].map((t, i) => (
          <button
            key={t}
            type="button"
            onClick={() => onRoleTab(TAB_ROLE[i])}
            className="relative z-10 text-[13px] font-medium text-white"
          >
            {t}
          </button>
        ))}
      </div>
      <div className="relative h-56 overflow-hidden rounded-[18px] bg-white/96 px-5 py-4 text-ink-2 shadow-[0_10px_24px_rgba(20,10,64,0.25)]">
        <div key={tab} className="animate-rise">
          {tab === 0 && (
            <>
              <p className="text-sm font-semibold">Licences</p>
              <p className="mt-1 text-[11px] text-muted">Microsoft 365 · 18 of 20 seats used</p>
              <div className="mt-3 h-2 rounded bg-mist">
                <div className="animate-grow-x h-full w-[90%] rounded bg-violet" />
              </div>
              <div className="my-3.5 h-px bg-mist" />
              <p className="text-xs font-semibold">Renewing soon</p>
              <div className="mt-2.5 flex flex-col gap-2.5">
                <Row tile={<AppTile letter="F" bg="#7156d9" />} name="Figma Professional" pill={<Pill>in 6 days</Pill>} />
                <Row tile={<AppTile letter="S" bg="#c6ff00" dark />} name="Slack Pro" pill={<Pill>in 12 days</Pill>} />
              </div>
            </>
          )}
          {tab === 1 && (
            <>
              <p className="text-sm font-semibold">Monthly spend</p>
              <p className="mt-1 text-[11px] text-muted">Jul – Dec · all subscriptions</p>
              <div className="relative mt-3 flex h-[116px] items-end justify-between border-t border-mist px-2">
                <div className="absolute inset-x-0 top-[42px] h-px bg-mist" />
                <div className="absolute inset-x-0 top-[84px] h-px bg-mist" />
                {[48, 70, 58, 86, 76, 106].map((h, i) => (
                  <div
                    key={i}
                    className={`animate-grow-y relative w-[30px] rounded-[7px] ${i === 5 ? "bg-violet" : "bg-mist"}`}
                    style={{ height: h, animationDelay: `${i * 70}ms` }}
                  />
                ))}
              </div>
              <div className="mt-1 flex justify-between px-3 text-[10px] text-muted">
                <span>Jul</span>
                <span>Dec</span>
              </div>
            </>
          )}
          {tab === 2 && (
            <>
              <p className="text-sm font-semibold">My tools</p>
              <p className="mt-1 text-[11px] text-muted">Apps assigned to you</p>
              <div className="mt-4 flex flex-col gap-2">
                {[
                  { t: <AppTile letter="F" bg="#7156d9" />, n: "Figma Professional", p: <Pill>Active</Pill> },
                  { t: <AppTile letter="S" bg="#c6ff00" dark />, n: "Slack Pro", p: <Pill>Active</Pill> },
                  { t: <AppTile letter="N" bg="#20202b" />, n: "Notion Plus", p: <Pill lime>Requested</Pill> },
                ].map((r, i) => (
                  <div key={r.n} className="animate-rise" style={{ animationDelay: `${i * 80}ms` }}>
                    <Row tile={r.t} name={r.n} pill={r.p} />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ tile, name, pill }: { tile: React.ReactNode; name: string; pill: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      {tile}
      <span className="flex-1 text-xs font-medium">{name}</span>
      {pill}
    </div>
  );
}

/* ---------- Step 2: seats preview ---------- */

const ASSIGNED: Record<TeamSizeId, number> = { "1": 1, "2-10": 8, "11-50": 18, "51-200": 19, "201-1k": 20, "1k+": 20 };
const INITIALS = ["AK", "RM", "SP", "JT", "NV", "DK", "LS", "MR", "PA", "GH", "YT", "BN", "CE", "AS", "VR", "KM", "TJ", "FN", "OL", "WE"];
const AVATAR_STYLES = [
  "bg-white text-violet",
  "bg-lime text-ink-2",
  "bg-violet text-white",
  "bg-mist text-violet",
  "bg-white text-violet",
];

function SeatsPreview({ size }: { size: TeamSizeId }) {
  const assigned = ASSIGNED[size];
  return (
    <div className="flex h-full flex-col p-[18px]">
      <div className="flex items-center justify-between">
        <PreviewLabel>MICROSOFT 365 BUSINESS</PreviewLabel>
        <span className="text-[11px] font-semibold">20 seats</span>
      </div>
      <div className="mx-auto my-auto grid grid-cols-5 gap-x-[22px] gap-y-[14px] py-2">
        {INITIALS.map((ini, i) => {
          const on = i < assigned;
          return (
            <span
              key={ini}
              className={`flex size-[46px] items-center justify-center rounded-full text-[12px] font-semibold transition-all duration-300 ${
                on ? `${AVATAR_STYLES[(i * 3 + Math.floor(i / 5)) % 5]} shadow-[0_4px_10px_rgba(20,10,64,0.2)]` : "border-[1.5px] border-lime text-lime"
              }`}
              style={{ transitionDelay: `${i * 18}ms` }}
            >
              {on ? ini : "+"}
            </span>
          );
        })}
      </div>
      <p className="flex items-center justify-center gap-2 text-[12px] font-medium">
        <span className="size-2 rounded-full bg-lime" />
        {assigned} assigned · {20 - assigned} seats available
      </p>
    </div>
  );
}

/* ---------- Step 3: subscriptions preview ---------- */

const CATEGORY_APPS: Record<CategoryId, { letter: string; bg: string; dark?: boolean; name: string; renews: string; cost: string }[]> = {
  design: [
    { letter: "F", bg: "#7156d9", name: "Figma Professional", renews: "Renews Nov 20", cost: "₹36,000" },
    { letter: "A", bg: "#e7e3f5", dark: true, name: "Adobe CC", renews: "Renews Dec 02", cost: "₹54,000" },
  ],
  communication: [{ letter: "S", bg: "#c6ff00", dark: true, name: "Slack Pro", renews: "Renews Nov 20", cost: "₹36,000" }],
  productivity: [{ letter: "M", bg: "#20202b", name: "Microsoft 365", renews: "Renews Nov 13", cost: "₹1,25,000" }],
  developer: [{ letter: "G", bg: "#20202b", name: "GitHub Team", renews: "Renews Jan 08", cost: "₹48,000" }],
  marketing: [{ letter: "H", bg: "#ff7a59", name: "HubSpot Starter", renews: "Renews Dec 18", cost: "₹42,000" }],
  hr: [{ letter: "R", bg: "#7156d9", name: "Rippling", renews: "Renews Feb 01", cost: "₹60,000" }],
  security: [{ letter: "1", bg: "#0572ec", name: "1Password Teams", renews: "Renews Jan 22", cost: "₹18,000" }],
  other: [],
};
const CATEGORY_ORDER: CategoryId[] = ["design", "communication", "productivity", "developer", "marketing", "hr", "security", "other"];

function SubscriptionsPreview({ categories }: { categories: CategoryId[] }) {
  const apps = CATEGORY_ORDER.filter((c) => categories.includes(c)).flatMap((c) => CATEGORY_APPS[c]);
  // Keep the design's ordering for the default selection: Figma, Slack, Microsoft, Adobe.
  const ordered = [...apps].sort((a, b) => (a.name === "Adobe CC" ? 1 : b.name === "Adobe CC" ? -1 : 0));
  return (
    <div className="flex h-full flex-col p-[18px]">
      <div className="flex items-center justify-between">
        <PreviewLabel>SUBSCRIPTIONS TRACKED</PreviewLabel>
        <span className="rounded-[10px] bg-lime px-2.5 py-0.5 text-[10px] font-semibold text-ink-2">
          {apps.length} {apps.length === 1 ? "tool" : "tools"}
        </span>
      </div>
      <div className="mt-3 flex flex-col gap-2.5">
        {ordered.length === 0 && (
          <p className="mt-10 text-center text-xs text-white/70">Pick a category to see matching tools.</p>
        )}
        {ordered.slice(0, 4).map((a, i) => (
          <div
            key={a.name}
            className="animate-rise flex items-center gap-2.5 rounded-xl bg-white/96 px-2.5 py-2.5 text-ink-2 shadow-[0_6px_16px_rgba(20,10,64,0.18)]"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <AppTile letter={a.letter} bg={a.bg} dark={a.dark} />
            <span className="flex flex-1 flex-col">
              <span className="text-[12px] font-semibold">{a.name}</span>
              <span className="text-[10px] text-muted">{a.renews}</span>
            </span>
            <span className="pr-1 text-[12px] font-semibold">{a.cost}</span>
          </div>
        ))}
      </div>
      <p className="mt-auto flex items-center justify-center gap-2 text-[11px] font-medium">
        <span className="flex size-4 items-center justify-center rounded-full bg-lime text-ink">
          <Icon.Check size={10} />
        </span>
        Imported from your spreadsheet
      </p>
    </div>
  );
}

/* ---------- Step 4: goals preview ---------- */

const SHORT_GOAL: Record<string, string> = {
  unused: "Cut unused subscriptions",
  renewals: "Never miss a renewal",
  licenses: "Assign licenses",
  "team-spend": "Spend by team",
  reports: "Finance reports",
  "failed-payments": "Failed payments",
};

function GoalsPreview({ goals }: { goals: string[] }) {
  // Bar heights as % of the chart area; the trend line rides just above the bar tops.
  const bars = [42, 58, 50, 72, 64, 90, 82];
  const cx = (i: number) => 12.5 + i * 42.5;
  const lineY = (i: number) => 100 - Math.min(97, bars[i] + 10);
  const line = bars.map((_, i) => `${i ? "L" : "M"}${cx(i)} ${lineY(i)}`).join(" ");
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="flex h-full flex-col gap-3 p-[18px]">
      <div className="flex items-center justify-between">
        <PreviewLabel>SPEND INSIGHTS</PreviewLabel>
        <span className="text-[10px] font-medium text-white/80">Jul – Jan</span>
      </div>
      <div className="relative min-h-0 flex-1">
        {[0, 33, 66].map((t) => (
          <div key={t} className="absolute inset-x-0 h-px bg-white/12" style={{ top: `${t}%` }} />
        ))}
        <div className="absolute inset-x-[10px] inset-y-0 flex items-end justify-between">
          {bars.map((h, i) => (
            <div
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              className={`animate-grow-y w-[30px] rounded-t-[6px] transition-colors ${
                i === 5 ? "bg-lime" : hover === i ? "bg-white" : "bg-mist"
              }`}
              style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
            />
          ))}
        </div>
        <svg className="absolute inset-x-[10px] inset-y-0 h-full" style={{ width: "calc(100% - 20px)" }} viewBox="0 0 280 100" preserveAspectRatio="none">
          <path d={line} fill="none" stroke="#c6ff00" strokeWidth="2" vectorEffect="non-scaling-stroke" className="animate-draw" />
        </svg>
        <span
          className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-ink-2 bg-lime"
          style={{ left: `calc(10px + (100% - 20px) * ${cx(6) / 280})`, top: `${lineY(6)}%` }}
        />
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        {goals.map((g) => (
          <span key={g} className="animate-rise flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 py-1 pl-1 pr-2.5 text-[11px] font-medium">
            <span className="flex size-4 items-center justify-center rounded-full bg-lime text-ink">
              <Icon.Check size={10} />
            </span>
            {SHORT_GOAL[g] ?? GOALS.find((x) => x.id === g)?.title}
          </span>
        ))}
      </div>
      <p className="text-center text-[11px] text-white/75">Your dashboard will highlight these goals</p>
    </div>
  );
}
