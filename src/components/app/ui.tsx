"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";

/* Section 1 refined style (Figma 706:536): cards white 55% + white 85% stroke,
   radius 20, soft violet shadow; Poppins Bold titles with a gradient icon tile. */

export const card =
  "rounded-[20px] border border-white/85 bg-white/55 shadow-[0_8px_24px_-6px_rgba(113,86,217,0.10)]";

export const TILE_GRADIENTS = {
  violet: "linear-gradient(135deg,#8B6FF0,#6A4FD6)",
  orange: "linear-gradient(135deg,#FDB35A,#F5902A)",
  teal: "linear-gradient(135deg,#2DD4BF,#0DA699)",
  pink: "linear-gradient(135deg,#F59BC0,#EC6A9D)",
  coral: "linear-gradient(135deg,#FF8A8A,#F0566E)",
  lime: "linear-gradient(135deg,#D9FF5C,#A8E000)",
  blue: "linear-gradient(135deg,#7CB6FF,#3F83F8)",
} as const;
export type TileColor = keyof typeof TILE_GRADIENTS;

export function GradientTile({ color = "violet", children, size = 36 }: { color?: TileColor; children: ReactNode; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[10px] text-white shadow-[0_4px_10px_-2px_rgba(80,60,160,0.25)]"
      style={{ width: size, height: size, background: TILE_GRADIENTS[color] }}
    >
      {children}
    </span>
  );
}

export function Card({ children, className = "", pad = true }: { children: ReactNode; className?: string; pad?: boolean }) {
  return <section className={`${card} card-hover ${pad ? "p-5 lg:px-6" : ""} flex min-w-0 flex-col gap-3.5 ${className}`}>{children}</section>;
}

export function CardHeader({
  icon,
  color = "violet",
  title,
  subtitle,
  action,
}: {
  icon?: ReactNode;
  color?: TileColor;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {icon && <GradientTile color={color}>{icon}</GradientTile>}
        <div className="min-w-0">
          <h2 className="truncate text-[18px] font-bold leading-[26px] text-ink">{title}</h2>
          {subtitle && <p className="truncate text-[12px] leading-4 text-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function ViewAll({ href, children = "View all", onClick }: { href?: string; children?: ReactNode; onClick?: () => void }) {
  const cls = "flex shrink-0 items-center gap-1 text-[14px] font-medium text-violet hover:underline";
  if (href)
    return (
      <Link href={href} className={cls}>
        {children} <Icon.ChevronRight size={16} />
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls}>
      {children} <Icon.ChevronRight size={16} />
    </button>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-9 text-ink lg:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] leading-5 text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  icon,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; icon?: ReactNode }) {
  const v =
    variant === "primary"
      ? "btn-shine bg-violet text-white shadow-[0_6px_16px_-4px_rgba(113,86,217,0.45)] hover:bg-[#6247cc] hover:shadow-[0_10px_22px_-6px_rgba(113,86,217,0.55)]"
      : variant === "danger"
        ? "bg-[#DB334D] text-white hover:bg-[#c42a43]"
        : variant === "ghost"
          ? "text-violet hover:bg-violet/10"
          : "border border-white/90 bg-white/70 text-ink hover:bg-white";
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[12px] px-4 text-[14px] font-medium transition duration-200 hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-55 ${v} ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}

export function Delta({ value, goodWhenUp = true, onDark = false }: { value: number | null; goodWhenUp?: boolean; onDark?: boolean }) {
  if (value === null || !Number.isFinite(value)) return <span className="text-[12px] text-muted">—</span>;
  const up = value >= 0;
  const good = up === goodWhenUp;
  const cls = onDark ? "bg-white/22 text-white" : good ? "bg-[#16996A]/12 text-[#16996A]" : "bg-[#DB334D]/12 text-[#DB334D]";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full py-0.5 pl-1.5 pr-2 text-[12px] font-semibold leading-4 ${cls}`}>
      {up ? <Icon.ArrowUp size={12} strokeWidth={2.4} /> : <Icon.ArrowDown size={12} strokeWidth={2.4} />}
      {Math.abs(value)}%
    </span>
  );
}

export function Sparkline({ values, color = "#16996A", width = 40, height = 22 }: { values: number[]; color?: string; width?: number; height?: number }) {
  if (values.length < 2) return <span style={{ width, height }} />;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (width - 2) + 1;
    const y = height - 2 - ((v - min) / (max - min || 1)) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg width={width} height={height} aria-hidden="true">
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KpiCard({
  label,
  value,
  delta,
  goodWhenUp = true,
  icon,
  iconBg,
  hero = false,
  spark,
  sparkColor,
  foot = "vs last month",
}: {
  label: string;
  value: ReactNode;
  delta?: number | null;
  goodWhenUp?: boolean;
  icon: ReactNode;
  iconBg?: string;
  hero?: boolean;
  spark?: number[];
  sparkColor?: string;
  foot?: ReactNode;
}) {
  return (
    <div
      className={`relative flex min-w-0 flex-1 flex-col gap-3.5 overflow-hidden rounded-[20px] border p-5 transition duration-200 hover:-translate-y-0.5 ${
        hero
          ? "border-white/35 text-white shadow-[0_12px_24px_-6px_rgba(113,86,217,0.35)]"
          : "border-white/85 bg-white/55 shadow-[0_8px_24px_-6px_rgba(113,86,217,0.10)] hover:shadow-[0_14px_30px_-8px_rgba(113,86,217,0.22)]"
      }`}
      style={hero ? { background: "linear-gradient(135deg,#7156D9,#A68AF8)" } : undefined}
    >
      {hero && (
        <>
          <span className="pointer-events-none absolute -right-6 -top-12 size-[110px] rounded-full bg-white/12" />
          <span className="pointer-events-none absolute -bottom-6 right-2 size-[70px] rounded-full bg-white/10" />
        </>
      )}
      {!hero && <span className="pointer-events-none absolute -right-8 -top-10 size-24 rounded-full opacity-40 blur-2xl" style={{ background: iconBg }} />}
      <div className="relative flex items-center gap-2.5">
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${hero ? "bg-white/92 text-violet" : ""}`} style={hero ? undefined : { background: iconBg }}>
          {icon}
        </span>
        <span className={`text-[14px] font-semibold leading-5 ${hero ? "text-white" : "text-ink"}`}>{label}</span>
      </div>
      <div className="relative flex items-end justify-between gap-2">
        <span className={`truncate font-bold leading-9 ${String(value).length > 8 ? "text-[22px] xl:text-[24px]" : "text-[26px] xl:text-[28px]"} ${hero ? "text-white" : "text-ink"}`}>{typeof value === "string" || typeof value === "number" ? <CountUp value={String(value)} /> : value}</span>
        {spark && <Sparkline values={spark} color={hero ? "#fff" : sparkColor} />}
      </div>
      <div className="relative flex items-center gap-2">
        {delta !== undefined && <Delta value={delta} goodWhenUp={goodWhenUp} onDark={hero} />}
        <span className={`truncate text-[12px] font-medium leading-4 ${hero ? "text-white/80" : "text-muted"}`}>{foot}</span>
      </div>
    </div>
  );
}

export function StatusPill({ tone, children }: { tone: "green" | "violet" | "orange" | "red" | "teal" | "gray"; children: ReactNode }) {
  const map = {
    green: "bg-[#16996A]/12 text-[#16996A]",
    violet: "bg-violet/12 text-violet",
    orange: "bg-[#F5902A]/18 text-[#C75C0A]",
    red: "bg-[#DB334D]/12 text-[#DB334D]",
    teal: "bg-[#00DCC5]/18 text-[#08857A]",
    gray: "bg-ink/8 text-ink-2",
  } as const;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium leading-4 ${map[tone]}`}>{children}</span>;
}

export function EmptyState({ icon, title, text, action, compact }: { icon: ReactNode; title: string; text: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`flex flex-1 flex-col items-center justify-center text-center ${compact ? "gap-1.5 px-4 py-2" : "gap-2.5 px-6 py-10"}`}>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-violet/12 text-violet">{icon}</span>
      <p className="text-[15px] font-semibold text-ink">{title}</p>
      <p className="max-w-sm text-[13px] text-muted">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 560,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-[#1E1A2E]/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className="animate-modal flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[24px] border border-white bg-[#F6F4FD] shadow-[0_24px_60px_-12px_rgba(40,20,120,0.35)] sm:rounded-[24px]"
        style={{ maxWidth: width }}
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
          <div>
            <h2 className="text-[20px] font-bold text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-ink/60 hover:bg-ink/5 hover:text-ink">
            <Icon.X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-3">{children}</div>
        {footer && <div className="flex justify-end gap-2.5 border-t border-ink/8 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Input({ label, hint, className = "", ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      <input
        {...rest}
        className="h-11 rounded-[12px] border border-white bg-white/85 px-3.5 text-[14px] text-ink outline-none transition placeholder:text-ink/35 focus:border-violet focus:shadow-[0_0_0_3px_rgba(113,86,217,0.15)]"
      />
      {hint && <span className="text-[12px] text-muted">{hint}</span>}
    </label>
  );
}

export function Select({
  label,
  options,
  className = "",
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; options: (string | { value: string; label: string })[] }) {
  const sel = (
    <select
      {...rest}
      className={`h-11 rounded-[12px] border border-white bg-white/85 px-3 text-[14px] text-ink outline-none focus:border-violet ${label ? "" : className}`}
    >
      {options.map((o) => {
        const v = typeof o === "string" ? { value: o, label: o } : o;
        return (
          <option key={v.value} value={v.value}>
            {v.label}
          </option>
        );
      })}
    </select>
  );
  if (!label) return sel;
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      {sel}
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex h-10 min-w-0 items-center gap-2 rounded-[12px] border border-white/90 bg-white/65 px-3">
      <Icon.Search size={17} className="shrink-0 text-muted" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="text-muted hover:text-ink">
          <Icon.X size={14} />
        </button>
      )}
    </label>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="flex w-fit flex-wrap gap-1 rounded-[12px] bg-[#4B3274]/10 p-1">
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[13px] font-medium transition ${
            value === t.id ? "bg-white text-ink shadow-sm" : "text-ink-2 hover:text-ink"
          }`}
        >
          {t.label}
          {t.count !== undefined && <span className={`rounded-full px-1.5 text-[11px] ${value === t.id ? "bg-violet/12 text-violet" : "bg-ink/8"}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Th({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <th className={`whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted ${className}`}>{children}</th>;
}
export function Td({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <td className={`px-3 py-3 align-middle text-[14px] text-ink ${className}`}>{children}</td>;
}

export function Bar({ pct, color = "#8C76DD", track = "var(--bar-track, #D8D5E7)", height = 6 }: { pct: number; color?: string; track?: string; height?: number }) {
  return (
    <span className="block w-full overflow-hidden rounded-full" style={{ background: track, height }}>
      <span className="animate-grow-x block h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} />
    </span>
  );
}

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div role="status" className="animate-toast fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-[14px] bg-ink px-5 py-3 text-[14px] font-medium text-white shadow-xl">
      {message}
    </div>
  );
}

/** Counts a figure such as "₹4,28,321", "146" or "84%" up from zero when it first appears. */
export function CountUp({ value, duration = 700 }: { value: string; duration?: number }) {
  const m = value.match(/^(\D*?)([\d,]+(?:\.\d+)?)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, "")) : NaN;
  const decimals = m && m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!Number.isFinite(target) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setN(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setN(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  if (!m || n === null) return <>{value}</>;
  const grouped = /\d,\d\d,\d/.test(m[2]) ? "en-IN" : "en-US";
  const shown = m[2].includes(",")
    ? n.toLocaleString(grouped, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : n.toFixed(decimals);
  return (
    <span className="tabular-nums">
      {m[1]}
      {shown}
      {m[3]}
    </span>
  );
}
