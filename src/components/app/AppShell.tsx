"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { Avatar, SLogo } from "@/components/brand";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { daysUntil } from "@/lib/data";
import { clearStep } from "@/lib/flow";
import { useTheme } from "@/lib/theme";

export const NAV = [
  { href: "/dashboard", label: "Home", icon: "Home" },
  { href: "/savings", label: "Savings", icon: "Wallet" },
  { href: "/employees", label: "Employee", icon: "Users" },
  { href: "/subscriptions", label: "Subscriptions", icon: "Ticket" },
  { href: "/finance", label: "Finance", icon: "Card" },
  { href: "/renewals", label: "Renewals", icon: "Renew" },
  { href: "/assignments", label: "Assignments", icon: "List" },
  { href: "/invoices", label: "Invoices & Payment", icon: "Invoice" },
  { href: "/reports", label: "Report", icon: "Report" },
  { href: "/settings", label: "Settings", icon: "Gear" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  // Onboarding is finished once the app opens, so /signin and Back no longer return to a setup step.
  useEffect(() => clearStep(), []);

  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-1.5 px-5">
      {NAV.map((n) => {
        const Ico = Icon[n.icon];
        const on = pathname === n.href || pathname.startsWith(n.href + "/");
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`group flex h-10 items-center gap-3.5 whitespace-nowrap rounded-[12px] px-4 text-[15px] transition active:scale-[0.97] ${
              on ? "animate-nav bg-violet font-medium text-white shadow-[0_6px_16px_-4px_rgba(113,86,217,0.3)]" : "text-ink hover:translate-x-0.5 hover:bg-white/60"
            }`}
          >
            <Ico size={22} className={`shrink-0 transition-transform duration-200 ${on ? "animate-pop" : "group-hover:-translate-y-px group-hover:scale-110"}`} />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="app-theme min-h-[calc(100dvh/var(--appz,1))] bg-lavender" style={{ zoom: "var(--appz, 1)" }}>
      {/* Sidebar panel (white 60%, Figma "Sidebar / Panel") */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col rounded-r-[20px] border border-white/90 bg-white/60 shadow-[6px_0_24px_-8px_rgba(113,86,217,0.08)] lg:flex">
        <Link href="/dashboard" className="flex h-[72px] items-center px-9" aria-label="Subnex home">
          <SLogo size={34} />
        </Link>
        <div className="mt-6 overflow-y-auto pb-6">{nav}</div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 bg-ink/30 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-[260px] rounded-r-[20px] bg-[#F3F1FB] pt-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex h-14 items-center justify-between px-7">
              <SLogo size={30} />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu">
                <Icon.X size={22} />
              </button>
            </div>
            <div className="mt-4">{nav}</div>
          </aside>
        </div>
      )}

      <div className="lg:pl-[232px]">
        <TopBar onMenu={() => setOpen(true)} />
        <main className="flex w-full flex-col gap-4 px-4 pb-10 pt-5 sm:px-6 lg:px-[26px] lg:pb-6">
          <div key={pathname} className="animate-page flex flex-col gap-4">{children}</div>
        </main>
      </div>
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex h-[71px] items-center gap-4 border-b border-ink/8 bg-lavender/85 px-4 backdrop-blur-md sm:px-6 lg:px-[26px]">
      <button type="button" onClick={onMenu} className="lg:hidden" aria-label="Open menu">
        <Icon.Menu size={24} />
      </button>
      <span className="lg:hidden">
        <SLogo size={28} />
      </span>
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-5">
        <ThemeToggle />
        <Notifications />
        <ProfileMenu />
      </div>
    </header>
  );
}

function GlobalSearch() {
  const { data } = useWorkspace();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const subs = data.subscriptions
      .filter((s) => s.name.toLowerCase().includes(t) || (s.vendor ?? "").toLowerCase().includes(t))
      .slice(0, 5)
      .map((s) => ({ key: s.id, label: s.name, meta: "Subscription", href: `/subscriptions?open=${s.id}`, sub: s }));
    const emps = data.employees
      .filter((e) => e.full_name.toLowerCase().includes(t) || (e.email ?? "").toLowerCase().includes(t))
      .slice(0, 5)
      .map((e) => ({ key: e.id, label: e.full_name, meta: e.department ?? "Employee", href: `/employees?open=${e.id}`, sub: null }));
    const pages = NAV.filter((n) => n.label.toLowerCase().includes(t)).map((n) => ({ key: n.href, label: n.label, meta: "Page", href: n.href, sub: null }));
    return [...pages, ...subs, ...emps];
  }, [q, data]);

  return (
    <div className="relative hidden max-w-[593px] flex-1 md:block">
      <label className="flex h-10 items-center gap-3 rounded-[10px] border border-ink/12 bg-white px-3.5 shadow-[0_1px_2px_rgba(30,26,46,0.06)] transition-[border-color,box-shadow] hover:border-ink/25 focus-within:border-violet focus-within:shadow-[0_0_0_3px_rgba(113,86,217,0.18)]">
        <Icon.Search size={20} className="text-ink-2" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) {
              router.push(results[0].href);
              setQ("");
            }
          }}
          placeholder="Search subscriptions, employees, apps..."
          aria-label="Search subscriptions, employees and apps"
          className="w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-2/80"
        />
      </label>
      {focus && q && (
        <div className="absolute left-0 right-0 top-12 overflow-hidden rounded-[16px] border border-white bg-[#F8F7FD] py-2 shadow-[0_18px_40px_-12px_rgba(40,20,120,0.3)]">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-[13px] text-muted">No matches for “{q}”</p>
          ) : (
            results.map((r) => (
              <Link key={r.key} href={r.href} onClick={() => setQ("")} className="flex items-center gap-3 px-4 py-2 hover:bg-violet/8">
                {r.sub ? <VendorMark vendor={r.sub.vendor} name={r.sub.name} size={24} /> : <Icon.ChevronRight size={16} className="text-muted" />}
                <span className="flex-1 text-[14px] text-ink">{r.label}</span>
                <span className="text-[12px] text-muted">{r.meta}</span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function useOutside(ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    const f = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, [ref, close]);
}

function ThemeToggle() {
  const { dark, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className="relative flex size-9 items-center justify-center overflow-hidden rounded-full text-ink transition hover:bg-ink/8"
    >
      <span key={dark ? "moon" : "sun"} className="animate-spin-in flex">
        {dark ? <Icon.Moon size={21} /> : <Icon.Sun size={22} />}
      </span>
    </button>
  );
}

function Notifications() {
  const { data, isAdmin } = useWorkspace();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false));
  const on = { renewals: true, failed: true, requests: true, ...data.company.setup.notifications };
  const items = [
    ...(isAdmin && on.requests
      ? data.members.filter((m) => m.status === "pending").map((m) => ({ k: "m" + m.user_id, t: `${m.full_name ?? m.email} asked to join`, href: "/employees" }))
      : []),
    ...data.requests.filter((r) => on.requests && r.status === "pending").map((r) => ({ k: "r" + r.id, t: `Access request: ${r.tool_name ?? "an app"}`, href: "/employees" })),
    ...data.invoices.filter((i) => on.failed && i.status === "failed").map((i) => ({
      k: "i" + i.id,
      t: `Payment failed: ${data.subscriptions.find((s) => s.id === i.subscription_id)?.name ?? i.number}`,
      href: "/invoices",
    })),
    ...data.subscriptions
      .filter((s) => on.renewals && s.status !== "cancelled" && s.renewal_date)
      .map((s) => ({ s, d: daysUntil(s.renewal_date)! }))
      .filter(({ d }) => d >= 0 && d <= (data.company.setup.reminder_days ?? 14))
      .sort((a, b) => a.d - b.d)
      .map(({ s, d }) => ({ k: "s" + s.id, t: `${s.name} renews ${d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}`, href: "/renewals" })),
  ];
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="group relative flex" aria-label={`Notifications, ${items.length} new`} onClick={() => setOpen((o) => !o)}>
        <Icon.Bell size={24} className="origin-top group-hover:animate-wiggle" />
        {items.length > 0 && <span className="animate-dot absolute right-0.5 top-0.5 size-[7px] rounded-full bg-violet ring-2 ring-lavender" />}
      </button>
      {open && (
        <div className="absolute right-0 top-10 w-[320px] overflow-hidden rounded-[16px] border border-white bg-[#F8F7FD] shadow-[0_18px_40px_-12px_rgba(40,20,120,0.3)]">
          <p className="border-b border-ink/8 px-4 py-3 text-[14px] font-semibold text-ink">Notifications</p>
          {items.length === 0 ? (
            <p className="px-4 py-5 text-[13px] text-muted">You’re all caught up.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {items.slice(0, 12).map((i) => (
                <li key={i.k}>
                  <Link href={i.href} onClick={() => setOpen(false)} className="block px-4 py-2.5 text-[13px] text-ink hover:bg-violet/8">
                    {i.t}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { me, membership, memberships, switchCompany } = useWorkspace();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false));
  const others = memberships.filter((m) => m.status === "active" && m.company_id !== membership.company_id);

  async function signOut() {
    await supabase().auth.signOut();
    router.replace("/signin");
  }

  return (
    <div className="relative" ref={ref}>
      <button type="button" className="flex items-center gap-1.5" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Avatar name={me.name} size={40} />
        <Icon.ChevronDown size={20} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-[260px] overflow-hidden rounded-[16px] border border-white bg-[#F8F7FD] py-1.5 shadow-[0_18px_40px_-12px_rgba(40,20,120,0.3)]">
          <div className="border-b border-ink/8 px-4 pb-3 pt-2">
            <p className="truncate text-[14px] font-semibold text-ink">{me.name}</p>
            <p className="truncate text-[12px] text-muted">{me.email}</p>
            <p className="mt-1.5 text-[12px] text-ink-2">
              {membership.company_name} · <span className="capitalize">{membership.role}</span>
            </p>
          </div>
          {others.map((o) => (
            <button key={o.company_id} type="button" onClick={() => switchCompany(o.company_id)} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[13px] text-ink hover:bg-violet/8">
              <Icon.Building size={16} /> Switch to {o.company_name}
            </button>
          ))}
          <Link href="/settings" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-[13px] text-ink hover:bg-violet/8">
            <Icon.Gear size={16} /> Settings
          </Link>
          <button type="button" onClick={signOut} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[13px] text-[#DB334D] hover:bg-violet/8">
            <Icon.LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
