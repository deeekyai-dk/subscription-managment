"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AuthIcon, Icon, Sparkle } from "@/components/icons";
import { VendorLogo } from "@/components/logos";
import { FitStage } from "@/components/FitStage";

/* ---------- Layout ---------- */

const SPARKLES = [
  { left: 500, top: 60, size: 12, color: "#c6ff00", d: 0 },
  { left: 320, top: 270, size: 8, color: "#fff", d: 0.6 },
  { left: 540, top: 320, size: 7, color: "#fff", d: 1.2 },
  { left: 30, top: 350, size: 9, color: "#c6ff00", d: 0.3 },
  { left: 510, top: 770, size: 11, color: "#fff", d: 0.9 },
  { left: 280, top: 910, size: 8, color: "#fff", d: 1.5 },
  { left: 100, top: 780, size: 7, color: "#c6ff00", d: 2.1 },
  { left: 440, top: 890, size: 9, color: "#fff", d: 1.8 },
];

export type SidebarProps = {
  title: string;
  text: string;
  /** Glass card under the intro. */
  card?: React.ReactNode;
  /** Step list, or check points when there are no steps. */
  steps?: { labels: string[]; current: number };
  points?: string[];
  footer: string;
};

function AuthSidebar({ title, text, card, steps, points, footer, desktop }: SidebarProps & { desktop: boolean }) {
  return (
    <aside
      className={`relative flex shrink-0 flex-col overflow-hidden rounded-[28px] bg-gradient-to-b from-[#0e0e16] to-[#262638] text-white ${
        desktop ? "h-full w-[580px] gap-6 px-12 py-11" : "gap-4 p-6 sm:p-8"
      }`}
    >
      <div className="animate-float-glow pointer-events-none absolute -left-[120px] top-[600px] size-[480px] rounded-full bg-[radial-gradient(circle,rgba(155,135,245,0.4),transparent_65%)] blur-2xl" />
      <div
        className="animate-float-glow pointer-events-none absolute left-[260px] -top-[120px] size-[300px] rounded-full bg-[radial-gradient(circle,rgba(231,227,245,0.14),transparent_65%)] blur-2xl"
        style={{ animationDelay: "-4s" }}
      />
      {desktop &&
        SPARKLES.map((s, i) => (
          <span key={i} className="animate-twinkle pointer-events-none absolute" style={{ left: s.left, top: s.top, animationDelay: `${s.d}s` }}>
            <Sparkle size={s.size} color={s.color} />
          </span>
        ))}

      <div className={`relative flex flex-col ${desktop ? "gap-9" : "gap-3"}`}>
        <p className={`font-semibold tracking-[0.16em] ${desktop ? "text-[28px]" : "text-xl"}`}>SUBNEX</p>
        <div className="flex flex-col gap-3">
          <h2 className={desktop ? "text-[36px] font-semibold leading-[46px]" : "text-2xl font-semibold leading-tight"}>{title}</h2>
          <p className="text-[15px] leading-6 text-white/80">{text}</p>
        </div>
      </div>

      {desktop && (
        <div className="relative flex flex-col gap-7 pt-3">
          {card}
          {points && (
            <ul className="flex flex-col gap-3.5">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm font-medium text-white/88">
                  <span className="flex size-7 items-center justify-center rounded-full bg-white/15 text-lime">
                    <Icon.Check size={14} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          )}
          {steps && (
            <ol className="flex flex-col gap-[22px]">
              {steps.labels.map((label, i) => {
                const state = i < steps.current ? "done" : i === steps.current ? "current" : "upcoming";
                return (
                  <li key={label} className="flex items-center gap-4">
                    <span
                      className={`flex size-9 items-center justify-center rounded-full text-sm transition-all duration-300 ${
                        state === "current"
                          ? "bg-lime font-semibold text-ink"
                          : state === "done"
                            ? "bg-white/20 text-white"
                            : "border-[1.5px] border-white/35 font-medium text-white/60"
                      }`}
                    >
                      {state === "done" ? <Icon.Check size={14} /> : i + 1}
                    </span>
                    <span className={`text-base ${state === "current" ? "font-semibold text-white" : state === "done" ? "font-medium text-white/80" : "font-medium text-white/55"}`}>
                      {label}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}

      {desktop && <p className="relative mt-auto text-[13px] leading-5 text-white/70">{footer}</p>}
    </aside>
  );
}

/** Form on the left, dark panel on the right, scaled to the window like the Figma frame. */
export function AuthShell({ sidebar, children }: { sidebar: SidebarProps; children: React.ReactNode }) {
  const render = (desktop: boolean) => (
    <div className={desktop ? "flex h-full flex-row gap-4 p-4" : "flex min-h-screen flex-col gap-3 bg-lavender p-3 sm:p-4"}>
      {!desktop && <AuthSidebar {...sidebar} desktop={false} />}
      {/* Form sits in a centred column beside the wider panel. */}
      <div className="flex min-w-0 flex-1 justify-center">
        <main
          className={
            desktop
              ? "flex w-full max-w-[680px] flex-col gap-8 py-12"
              : "flex w-full min-w-0 flex-col gap-6 px-2 py-6 sm:px-6"
          }
        >
          {children}
        </main>
      </div>
      {desktop && <AuthSidebar {...sidebar} desktop />}
    </div>
  );
  return (
    <FitStage designH={1024} mobile={render(false)}>
      {render(true)}
    </FitStage>
  );
}

/* ---------- Form header ---------- */

export function TopBar({ eyebrow, right }: { eyebrow?: string; right?: React.ReactNode }) {
  return (
    <div className="flex min-h-[21px] items-center justify-between gap-4">
      <p className="text-xs font-semibold tracking-[0.08em] text-violet">{eyebrow}</p>
      <div className="text-sm font-medium text-ink/60">{right}</div>
    </div>
  );
}

export function TextLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: React.ReactNode }) {
  const cls = "font-semibold text-violet transition hover:text-[#5a40c4] hover:underline underline-offset-4";
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

export function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center gap-1.5 text-sm font-medium text-ink/60 transition hover:text-violet">
      <Icon.ArrowLeft size={16} />
      Back
    </Link>
  );
}

export function Progress({ total, current }: { total: number; current: number }) {
  return (
    <div className="-mt-4 flex gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current + 1}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-violet/20">
          <div className="h-full rounded-full bg-violet transition-[width] duration-500 ease-out" style={{ width: i <= current ? "100%" : "0%" }} />
        </div>
      ))}
    </div>
  );
}

export function Heading({ title, sub }: { title: string; sub: React.ReactNode }) {
  return (
    <div className="animate-rise flex flex-col gap-2">
      <h1 className="text-[26px] font-semibold leading-tight text-ink sm:text-[35px] sm:leading-[44px]">{title}</h1>
      <p className="text-[15px] leading-6 text-ink/65">{sub}</p>
    </div>
  );
}

/* ---------- Controls ---------- */

export const fieldBox =
  "flex h-13 items-center gap-3 rounded-[13px] border bg-white/60 border-white/90 px-[17px] transition focus-within:border-[1.5px] focus-within:border-violet focus-within:bg-white/96 focus-within:shadow-[0_0_0_4px_rgba(113,86,217,0.14)]";

export function Field({
  label,
  icon,
  error,
  hint,
  trailing,
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  const id = input.id ?? input.name;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[13px] font-medium text-ink/75">
        {label}
      </label>
      <div className={`${fieldBox} ${error ? "border-[1.5px]! border-[#d64545]!" : ""} ${input.readOnly ? "bg-white/40!" : ""}`}>
        {icon && <span className="shrink-0 text-[#8c89a0]">{icon}</span>}
        <input
          id={id}
          {...input}
          aria-invalid={!!error}
          className="h-full w-full min-w-0 bg-transparent text-base text-ink outline-none placeholder:text-ink/40 sm:text-[15px] read-only:text-ink/60"
        />
        {trailing}
      </div>
      {error ? (
        <p className="text-[13px] text-[#c03535]" role="alert">
          {error}
        </p>
      ) : (
        hint && <div className="text-xs text-ink/60">{hint}</div>
      )}
    </div>
  );
}

export function PasswordField({ meter, ...p }: React.ComponentProps<typeof Field> & { meter?: number }) {
  const [show, setShow] = useState(false);
  const labels = ["", "Too short", "Weak password", "Good password", "Strong password"];
  const colors = ["", "#d64545", "#e0902a", "#7156d9", "#2f9e57"];
  return (
    <div className="flex flex-col gap-2.5">
      <Field
        {...p}
        type={show ? "text" : "password"}
        icon={<AuthIcon.Lock size={17} />}
        trailing={
          <button type="button" onClick={() => setShow((s) => !s)} className="shrink-0 text-[#8c89a0] hover:text-violet" aria-label={show ? "Hide password" : "Show password"}>
            {show ? <AuthIcon.EyeOff size={17} /> : <AuthIcon.Eye size={17} />}
          </button>
        }
      />
      {meter !== undefined && meter > 0 && !p.error && (
        <div className="flex items-center gap-3">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className="h-1 w-12 rounded-full transition-colors" style={{ background: i <= meter ? colors[meter] : "rgba(23,23,33,0.12)" }} />
          ))}
          <span className="text-xs font-medium" style={{ color: colors[meter] }}>
            {labels[meter]}
          </span>
        </div>
      )}
    </div>
  );
}

export function PrimaryButton({ children, busy, ...b }: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      type="submit"
      {...b}
      disabled={b.disabled || busy}
      className="flex h-13 shrink-0 items-center justify-center gap-2.5 rounded-[13px] bg-violet px-7 text-[15px] font-medium text-white shadow-[0_8px_18px_rgba(113,86,217,0.33)] transition hover:-translate-y-0.5 hover:bg-[#6447d1] disabled:pointer-events-none disabled:opacity-50"
    >
      {busy ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : null}
      {children}
      {!busy && <Icon.ArrowRight size={17} />}
    </button>
  );
}

export function SecondaryButton({ children, ...b }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...b}
      className="flex h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-white/90 bg-white/80 px-[18px] text-sm font-medium text-ink transition hover:border-violet/40 hover:text-violet"
    >
      {children}
    </button>
  );
}

export function SocialButtons({ onPick, label }: { onPick: (p: "google" | "microsoft") => void; label: string }) {
  return (
    <>
      <div className="grid gap-3.5 sm:grid-cols-2">
        {(["google", "microsoft"] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPick(p)}
            className="flex h-13 items-center justify-center gap-2.5 rounded-[13px] border border-white/90 bg-white/60 px-5 text-[15px] font-medium text-ink transition hover:border-violet/40 hover:bg-white/85"
          >
            <VendorLogo vendor={p} size={19} />
            Continue with {p === "google" ? "Google" : "Microsoft"}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-4 text-[13px] text-ink/50">
        <span className="h-px flex-1 bg-ink/12" />
        {label}
        <span className="h-px flex-1 bg-ink/12" />
      </div>
    </>
  );
}

/** Light card with an icon tile, used for "Got an invite link?" and similar. */
export function InfoCard({
  icon,
  title,
  text,
  href,
  onClick,
  trailing,
  selected,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  href?: string;
  onClick?: () => void;
  trailing?: React.ReactNode;
  selected?: boolean;
}) {
  const cls = `flex w-full items-center gap-3.5 rounded-[18px] border-2 px-[18px] py-3.5 text-left transition ${
    selected ? "border-violet bg-white/92 shadow-[0_8px_24px_rgba(113,86,217,0.18)]" : "border-white/90 bg-white/45"
  } ${href || onClick ? "hover:border-violet/40 hover:bg-white/70" : ""}`;
  const body = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet/12 text-violet [&_svg]:size-5">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-medium text-ink">{title}</span>
        <span className="text-[13px] leading-5 text-ink/60">{text}</span>
      </span>
      {trailing}
    </>
  );
  if (href)
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  return <div className={cls}>{body}</div>;
}

export function Radio({ on }: { on: boolean }) {
  return (
    <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 transition ${on ? "border-violet bg-violet" : "border-violet/45"}`}>
      <span className={`size-2 rounded-full bg-white transition ${on ? "scale-100" : "scale-0"}`} />
    </span>
  );
}

export function Pill({ tone = "violet", children }: { tone?: "violet" | "green" | "amber"; children: React.ReactNode }) {
  const t = {
    violet: "bg-violet/12 text-violet",
    green: "bg-[#2f9e57]/14 text-[#23804a]",
    amber: "bg-[#f3a33a]/20 text-[#a5600b]",
  }[tone];
  return <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${t}`}>{children}</span>;
}

/* ---------- People & company ---------- */

const AVATAR_COLORS: Record<string, string> = {
  PN: "#7156d9",
  RJ: "#e2487f",
  MS: "#1ea0e6",
  AK: "#f39a1a",
};

const FALLBACK_COLORS = ["#7156d9", "#f39a1a", "#1ea0e6", "#e2487f", "#2f9e57"];

export function Avatars({ list = ["PN", "RJ", "MS", "AK"], size = 24, ring = "#fff" }: { list?: string[]; size?: number; ring?: string }) {
  return (
    <span className="flex">
      {list.map((a, i) => (
        <span
          key={a + i}
          className="-ml-1.5 flex items-center justify-center rounded-full font-semibold text-white first:ml-0"
          style={{ width: size, height: size, fontSize: size * 0.36, background: AVATAR_COLORS[a] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length], boxShadow: `0 0 0 2px ${ring}` }}
        >
          {a}
        </span>
      ))}
    </span>
  );
}

export function CompanyMark({ letter = "A", size = 44 }: { letter?: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-xl bg-ink font-semibold text-lime" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {letter}
    </span>
  );
}

/** Glass card on the dark panel showing the company being joined. */
export function SidebarCompany({ name, domain, members, status }: { name: string; domain: string; members: number; status: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-3xl border border-white/22 bg-white/10 p-5 backdrop-blur-xl">
      <div className="flex items-center gap-3.5">
        <CompanyMark letter={name[0]} />
        <div>
          <p className="text-base font-semibold">{name}</p>
          <p className="text-[13px] text-white/60">
            {domain} · {members} members
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Avatars size={26} ring="#2a2a3a" />
        <span className="flex items-center gap-1.5 text-[13px] font-medium text-white/90 [&_svg]:text-lime">{status}</span>
      </div>
    </div>
  );
}

export function GlassCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-3xl border border-white/22 bg-white/10 p-5 backdrop-blur-xl">
      <p className="text-[10px] font-semibold tracking-[0.1em] text-white/60">{label}</p>
      {children}
    </div>
  );
}

/* ---------- Code input ---------- */

/** Boxes for a one-time or company code. `groups` splits the boxes with a dash, e.g. [4, 4]. */
export function CodeInput({
  length,
  value,
  onChange,
  groups,
  numeric = true,
  label,
  invalid,
}: {
  length: number;
  value: string;
  onChange: (v: string) => void;
  groups?: number[];
  numeric?: boolean;
  label: string;
  invalid?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const clean = (s: string) => (numeric ? s.replace(/\D/g, "") : s.replace(/[^a-z0-9]/gi, "").toUpperCase());

  function setAt(i: number, raw: string) {
    const chars = clean(raw);
    if (!chars) return;
    const arr = value.padEnd(length, " ").split("");
    for (let k = 0; k < chars.length && i + k < length; k++) arr[i + k] = chars[k];
    const next = arr.join("").replace(/\s+$/, "");
    onChange(next);
    refs.current[Math.min(length - 1, i + chars.length)]?.focus();
  }

  function onKey(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = value.padEnd(length, " ").split("");
      if (arr[i] && arr[i] !== " ") arr[i] = " ";
      else if (i > 0) {
        arr[i - 1] = " ";
        refs.current[i - 1]?.focus();
      }
      onChange(arr.join("").replace(/\s+$/, ""));
    } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
  }

  const breaks = new Set<number>();
  if (groups) groups.reduce((acc, g) => (breaks.add(acc + g), acc + g), 0);

  return (
    <div className="flex items-center gap-2 sm:gap-3" role="group" aria-label={label}>
      {Array.from({ length }, (_, i) => {
        const ch = value[i]?.trim() ?? "";
        return (
          <span key={i} className="contents">
            {breaks.has(i) && <span className="h-0.5 w-3 shrink-0 rounded bg-ink/25" aria-hidden="true" />}
            <input
              ref={(el) => {
                refs.current[i] = el;
              }}
              value={ch}
              inputMode={numeric ? "numeric" : "text"}
              autoComplete={i === 0 && numeric ? "one-time-code" : "off"}
              aria-label={`${label} character ${i + 1}`}
              maxLength={length}
              onChange={(e) => setAt(i, e.target.value.slice(ch ? 1 : 0) || e.target.value)}
              onKeyDown={(e) => onKey(i, e)}
              onFocus={(e) => e.target.select()}
              className={`h-14 w-full min-w-0 max-w-[96px] rounded-[14px] border-2 text-center text-2xl font-semibold text-ink outline-none transition sm:h-[76px] sm:text-[30px] ${
                invalid
                  ? "border-[#d64545] bg-white/90"
                  : ch
                    ? "border-white bg-white/92"
                    : "border-white/90 bg-white/50 focus:border-violet focus:bg-white/96 focus:shadow-[0_0_0_4px_rgba(113,86,217,0.14)]"
              }`}
            />
          </span>
        );
      })}
    </div>
  );
}

/** Pushes the actions row to the bottom on desktop. */
export function Spacer() {
  return <div className="min-h-2 flex-1" />;
}

export function Actions({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-4">{children}</div>;
}
