"use client";

import Link from "next/link";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Icon, Sparkle } from "@/components/icons";
import { VendorLogo } from "@/components/logos";
import { SLogo } from "@/components/brand";

/* Auth / Sign up & company join (Light panel), Figma section 608:486.
   1440×1024 frame: form column (64/48 padding) + 480px gradient panel. */

export type Primary = {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** Submit the surrounding form instead of calling onClick. */
  submit?: boolean;
};

export function AuthShell({
  eyebrow,
  topRight,
  progress,
  title,
  subtitle,
  children,
  footerLeft,
  primary,
  panel,
  onSubmit,
}: {
  eyebrow: string;
  topRight?: ReactNode;
  progress?: { step: number; total: number };
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  footerLeft?: ReactNode;
  primary?: Primary;
  panel: ReactNode;
  onSubmit?: () => void;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-violet">{eyebrow}</p>
        <div className="text-[14px] font-medium text-ink/60">{topRight}</div>
      </div>
      {progress && (
        <div className="-mt-2 flex gap-2" aria-label={`Step ${progress.step} of ${progress.total}`}>
          {Array.from({ length: progress.total }, (_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-violet/25">
              {i < progress.step && <span className={`block h-full rounded-full bg-violet ${i === progress.step - 1 ? "animate-grow-x-fast" : ""}`} />}
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] font-semibold leading-tight text-ink sm:text-[38px] short:sm:text-[32px] tiny:sm:text-[28px] micro:sm:text-[24px]">{title}</h1>
        {subtitle && <p className="text-[16px] text-ink/65">{subtitle}</p>}
      </div>
      <div className="flex flex-col gap-5 short:gap-4 tiny:gap-3 micro:gap-2.5">{children}</div>
      <div className="min-h-4 flex-1" />
      {(footerLeft || primary) && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>{footerLeft}</div>
          {primary && (
            <PrimaryButton
              type={primary.submit ? "submit" : "button"}
              onClick={primary.submit ? undefined : primary.onClick}
              disabled={primary.disabled || primary.loading}
              loading={primary.loading}
            >
              {primary.label}
            </PrimaryButton>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen gap-4 bg-white p-4 lg:h-[calc(100dvh/var(--az,1))] lg:min-h-0" style={{ zoom: "var(--az, 1)" }}>
      {onSubmit ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="flex min-w-0 flex-1 flex-col gap-8 overflow-y-auto px-4 py-8 sm:px-10 lg:px-16 lg:py-12 short:lg:py-8 tiny:lg:py-6 micro:lg:py-4"
        >
          <div className="mx-auto flex w-full stagger mx-auto-fix max-w-[784px] flex-1 flex-col gap-8 short:gap-6 tiny:gap-4 micro:gap-3">{body}</div>
        </form>
      ) : (
        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-4 py-8 sm:px-10 lg:px-16 lg:py-12 short:lg:py-8 tiny:lg:py-6 micro:lg:py-4">
          <div className="stagger mx-auto flex w-full max-w-[784px] flex-1 flex-col gap-8 short:gap-6 tiny:gap-4 micro:gap-3">{body}</div>
        </main>
      )}
      {panel}
    </div>
  );
}

export function PrimaryButton({
  children,
  loading,
  className = "",
  arrow = true,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; arrow?: boolean }) {
  return (
    <button
      {...rest}
      className={`group flex items-center gap-2.5 rounded-[14px] bg-violet px-7 py-4 text-[15px] font-bold text-white shadow-[0_8px_20px_rgba(113,86,217,0.35)] transition hover:bg-[#6247cc] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading ? <Spinner /> : null}
      {children}
      {arrow && !loading ? <Icon.ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" /> : null}
    </button>
  );
}

export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-2 border-current border-r-transparent"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

export function TextLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: ReactNode }) {
  const cls = "font-semibold text-violet hover:underline";
  if (href)
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

export function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="flex items-center gap-1.5 text-[14px] font-medium text-ink/60 hover:text-ink">
      <Icon.ArrowLeft size={16} /> Back
    </Link>
  );
}

/* ---------- right panel ---------- */

export function Panel({ title, text, children, footnote }: { title: ReactNode; text: ReactNode; children?: ReactNode; footnote?: ReactNode }) {
  return (
    <aside className="relative hidden w-[480px] shrink-0 flex-col overflow-hidden rounded-[28px] border border-white/90 bg-gradient-to-b from-[#f8f6ff] via-[#e8e2fc] via-55% to-[#cbbff5] p-11 short:p-8 tiny:p-7 lg:flex">
      <div className="pointer-events-none absolute -left-[181px] top-[62%] size-[480px] rounded-full bg-[#9d86f0]/55 blur-[90px]" />
      <div className="pointer-events-none absolute -top-[111px] left-[239px] size-[300px] rounded-full bg-[#b9a8f7]/70 blur-[70px]" />
      {[
        [399, 59, 14, "#7156D9"],
        [299, 249, 9, "#7156D9"],
        [439, 299, 7, "#7156D9"],
        [29, 329, 10, "#7156D9"],
        [419, 759, 12, "#7156D9"],
        [89, 769, 7, "#7156D9"],
        [359, 879, 9, "#7156D9"],
        [229, 899, 8, "#7156D9"],
      ].map(([x, y, s, c], i) => (
        <span key={i} className="pointer-events-none absolute animate-twinkle" style={{ left: x, top: `${((y as number) / 1000) * 100}%`, animationDelay: `${i * 0.4}s` }}>
          <Sparkle size={s as number} color={c as string} />
        </span>
      ))}
      <div className="stagger relative flex flex-col gap-9 short:gap-6 tiny:gap-4">
        <SLogo size={49} />
        <div className="flex flex-col gap-3">
          <h2 className="text-[36px] font-semibold leading-[46px] text-ink short:text-[30px] short:leading-[38px] tiny:text-[26px] tiny:leading-[34px]">{title}</h2>
          <p className="text-[15px] leading-6 text-ink/70">{text}</p>
        </div>
      </div>
      <div className="stagger relative flex flex-col gap-7 pt-3 short:gap-5 tiny:gap-4 tiny:pt-1">{children}</div>
      <div className="flex-1" />
      {footnote && <p className="relative text-[13px] leading-5 text-ink/60">{footnote}</p>}
    </aside>
  );
}

export function GlassCard({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-[24px] border border-white/95 bg-white/50 p-5 backdrop-blur-[10px]">
      {label && <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/60">{label}</p>}
      {children}
    </div>
  );
}

export function TrustPoints({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-3.5">
      {items.map((t) => (
        <li key={t} className="flex items-center gap-3 text-[14px] font-medium text-ink/70">
          <span className="flex size-7 items-center justify-center rounded-full bg-white/60 text-violet">
            <Icon.Check size={14} strokeWidth={2.4} />
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
}

export function StepList({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-col gap-[22px] short:gap-3.5 tiny:gap-2.5">
      {steps.map((s, i) => {
        const n = i + 1;
        const done = n < current;
        const on = n === current;
        return (
          <li key={s} className="flex items-center gap-4">
            <span
              className={`flex size-9 short:size-8 items-center justify-center rounded-full text-[14px] font-semibold ${
                on ? "animate-ring bg-violet text-ink" : done ? "bg-white text-violet" : "border border-white/95 font-medium text-ink/60"
              }`}
            >
              {done ? <Icon.Check size={13} strokeWidth={2.4} className="animate-pop" /> : n}
            </span>
            <span className={`text-[16px] ${on ? "font-semibold text-ink" : "font-medium text-ink/65"}`}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

export const ADMIN_STEPS = ["Create account", "Verify email", "Company details", "Set up workspace", "Invite team"];
export const JOIN_STEPS = ["Your role", "Create account", "Verify email", "Join company"];
export const INVITE_STEPS = ["Accept invite", "Verify email"];

export const ADMIN_PANEL = {
  title: "Create your company workspace",
  text: "Five short steps and every subscription your team pays for is in one place.",
};
export const JOIN_PANEL = {
  title: "Join your team on Subnex",
  text: "Connect to your company so you can see your tools and request access.",
};

/* ---------- form controls ---------- */

export function Field({
  label,
  icon,
  right,
  hint,
  error,
  className = "",
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: ReactNode;
  right?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
}) {
  return (
    <label className={`flex flex-col gap-2 ${className}`}>
      <span className="text-[13px] font-medium text-ink/75">{label}</span>
      <span
        className={`group flex h-14 short:h-12 micro:h-11 items-center gap-3 rounded-[14px] border px-[18px] transition focus-within:border-[1.5px] focus-within:border-violet focus-within:bg-white/95 focus-within:shadow-[0_0_0_4px_rgba(113,86,217,0.14)] ${
          error ? "border-[#DB334D] bg-white/80" : "border-[#c8c4c4]/90 bg-white/60"
        } ${input.readOnly ? "bg-white/40" : ""}`}
      >
        {icon && <span className="text-ink/55 transition-colors group-focus-within:text-violet">{icon}</span>}
        <input
          {...input}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink/40 read-only:text-ink/70"
        />
        {right}
      </span>
      {error ? (
        <span className="text-[12px] text-[#DB334D]">{error}</span>
      ) : hint ? (
        <span className="flex items-center gap-1.5 text-[12px] text-ink/60">{hint}</span>
      ) : null}
    </label>
  );
}

export function PasswordField({
  label = "Password",
  value,
  onChange,
  strength = false,
  autoComplete = "current-password",
  error,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  strength?: boolean;
  autoComplete?: string;
  error?: string | null;
}) {
  const [show, setShow] = useState(false);
  const score = passwordScore(value);
  return (
    <div className="flex flex-col gap-2">
      <Field
        label={label}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        icon={<Icon.Lock size={18} />}
        autoComplete={autoComplete}
        error={error}
        right={
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="text-ink/55 hover:text-ink">
            {show ? <Icon.EyeOff size={18} /> : <Icon.Eye size={18} />}
          </button>
        }
      />
      {strength && value && (
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-1 w-14 rounded-[2px] transition-colors duration-300 ${i < score ? (score >= 3 ? "bg-violet" : "bg-[#ED7A1A]") : "bg-ink/15"}`} />
          ))}
          <span className={`ml-2 text-[12px] font-medium ${score >= 3 ? "text-violet" : "text-[#C75C0A]"}`}>
            {score >= 3 ? "Strong password" : score === 2 ? "Okay password" : "Weak password"}
          </span>
        </div>
      )}
    </div>
  );
}

export function passwordScore(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p) || /[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(4, s);
}

export function SocialButtons({ onGoogle, onMicrosoft, disabled }: { onGoogle: () => void; onMicrosoft: () => void; disabled?: boolean }) {
  const cls =
    "flex h-14 short:h-12 micro:h-11 flex-1 items-center justify-center gap-2.5 rounded-[14px] border border-[#c8c4c4]/90 bg-white/60 px-5 text-[15px] font-bold text-ink transition hover:bg-white/85 disabled:opacity-60";
  return (
    <div className="flex flex-col gap-3.5 sm:flex-row">
      <button type="button" className={cls} onClick={onGoogle} disabled={disabled}>
        <VendorLogo vendor="google" size={20} /> Continue with Google
      </button>
      <button type="button" className={cls} onClick={onMicrosoft} disabled={disabled}>
        <VendorLogo vendor="microsoft" size={18} /> Continue with Microsoft
      </button>
    </div>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 text-[13px] text-ink/50">
      <span className="h-px flex-1 bg-ink/10" />
      {children}
      <span className="h-px flex-1 bg-ink/10" />
    </div>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: ReactNode }) {
  const cls =
    tone === "error"
      ? "border-[#DB334D]/25 bg-[#FFE8EC] text-[#A3243A]"
      : tone === "success"
        ? "border-violet/25 bg-violet/10 text-[#4B36A8]"
        : "border-[#c8c4c4]/90 bg-white/50 text-ink/75";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`${tone === "error" ? "animate-shake" : "animate-rise"} flex items-start gap-2.5 rounded-[14px] border px-4 py-3 text-[13px] ${cls}`}>
      <Icon.Info size={16} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function IconTile({ children, size = 44 }: { children: ReactNode; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-[12px] bg-violet/12 text-violet" style={{ width: size, height: size }}>
      {children}
    </span>
  );
}

export function InfoCard({ icon, title, text, action, onClick }: { icon: ReactNode; title: string; text: string; action?: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      <IconTile>{icon}</IconTile>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="text-[15px] font-medium text-ink">{title}</span>
        <span className="text-[13px] text-ink/60">{text}</span>
      </span>
      {action}
    </>
  );
  const cls = "flex flex-1 items-center gap-3.5 rounded-[20px] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(113,86,217,0.10)] border border-[#c8c4c4]/90 bg-white/45 px-[18px] py-4 short:py-3";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition hover:bg-white/70`}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Large selectable row with an icon, used for choices (company found, role, setup questions). */
export function ChoiceRow({
  selected,
  onSelect,
  icon,
  title,
  text,
  badge,
  multi,
  leading,
}: {
  selected: boolean;
  onSelect: () => void;
  icon?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  badge?: ReactNode;
  multi?: boolean;
  leading?: ReactNode;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-center gap-3.5 rounded-[18px] border px-[18px] py-3.5 short:py-2.5 text-left transition ${
        selected
          ? "border-violet bg-white/90 shadow-[0_10px_24px_rgba(113,86,217,0.12)]"
          : "border-[#c8c4c4]/90 bg-white/45 hover:-translate-y-0.5 hover:border-violet/40 hover:bg-white/65"
      }`}
    >
      {leading ?? (icon ? <IconTile size={40}>{icon}</IconTile> : null)}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-medium text-ink">{title}</span>
        {text && <span className="text-[13px] text-ink/60">{text}</span>}
      </span>
      {badge}
      <Check selected={selected} multi={multi} />
    </button>
  );
}

export function Check({ selected, multi }: { selected: boolean; multi?: boolean }) {
  if (multi)
    return (
      <span className={`flex size-5 shrink-0 items-center justify-center rounded-[6px] border ${selected ? "border-violet bg-violet text-white" : "border-violet/50"}`}>
        {selected && <Icon.Check size={13} strokeWidth={2.6} className="animate-pop" />}
      </span>
    );
  return (
    <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] ${selected ? "border-violet" : "border-violet/50"}`}>
      {selected && <span className="size-2.5 animate-pop rounded-full bg-violet" />}
    </span>
  );
}

export function Pill({ children, tone = "violet" }: { children: ReactNode; tone?: "violet" | "green" | "orange" }) {
  const cls =
    tone === "green" ? "bg-violet/12 text-violet" : tone === "orange" ? "bg-[#F5902A]/20 text-[#C75C0A]" : "bg-violet/12 text-violet";
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium ${cls}`}>{children}</span>;
}
