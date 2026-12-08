"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import {
  CATEGORIES,
  DEFAULT_ANSWERS,
  GOALS,
  MAX_GOALS,
  ROLES,
  TEAM_SIZES,
  saveAnswers,
  type CategoryId,
  type GoalId,
  type OnboardingAnswers,
} from "@/lib/onboarding";
import { OnboardingSidebar } from "./Sidebar";
import { FitStage } from "@/components/FitStage";

const STEPS = [
  {
    title: "What best describes your role?",
    sub: "We'll tailor your dashboard to what matters most to you.",
  },
  {
    title: "How big is your team?",
    sub: "This helps us set up employee licenses and seat limits.",
  },
  {
    title: "Which subscriptions do you want to track?",
    sub: "Pick all that apply. You can add more later.",
  },
  {
    title: "What's your main goal with Subnex?",
    sub: "Choose up to 3. We'll highlight these on your dashboard.",
  },
];

export function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>(DEFAULT_ANSWERS);
  const last = step === STEPS.length - 1;

  function next() {
    if (last) {
      saveAnswers(answers);
      router.push("/dashboard");
      return;
    }
    setStep((s) => s + 1);
  }

  function toggleCategory(id: CategoryId) {
    setAnswers((a) => ({
      ...a,
      categories: a.categories.includes(id)
        ? a.categories.filter((c) => c !== id)
        : [...a.categories, id],
    }));
  }

  function toggleGoal(id: GoalId) {
    setAnswers((a) => {
      if (a.goals.includes(id)) return { ...a, goals: a.goals.filter((g) => g !== id) };
      if (a.goals.length >= MAX_GOALS) return a;
      return { ...a, goals: [...a.goals, id] };
    });
  }

  const canContinue =
    (step !== 2 || answers.categories.length > 0) && (step !== 3 || answers.goals.length > 0);

  const render = (desktop: boolean) => (
    <div className={desktop ? "flex h-full flex-row gap-4 p-4" : "flex min-h-screen flex-col gap-4 bg-lavender p-3 sm:p-4"}>
      <OnboardingSidebar
        desktop={desktop}
        step={step}
        answers={answers}
        onRoleTab={(role) => setAnswers((a) => ({ ...a, role }))}
      />

      <main className={desktop ? "mx-auto flex w-full min-w-0 max-w-[1040px] flex-1 flex-col gap-8 px-16 py-12" : "flex min-w-0 flex-1 flex-col gap-8 px-3 py-6 sm:px-8"}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold tracking-[0.08em] text-violet">
            STEP {step + 1} OF {STEPS.length}
          </p>
          {last ? (
            <p className="text-sm font-medium text-ink/60">Almost done</p>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="text-sm font-medium text-ink/60 transition hover:text-violet"
            >
              Skip for now
            </button>
          )}
        </div>

        <div className="flex gap-2" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step + 1}>
          {STEPS.map((_, i) => (
            <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-violet/20">
              <div
                className="h-full rounded-full bg-violet transition-[width] duration-500 ease-out"
                style={{ width: i <= step ? "100%" : "0%" }}
              />
            </div>
          ))}
        </div>

        <div key={`q-${step}`} className="animate-rise flex flex-col gap-2">
          <h1 className={desktop ? "text-[38px] font-semibold leading-[48px] text-ink" : "text-[28px] font-semibold leading-tight text-ink sm:text-[38px] sm:leading-[48px]"}>
            {STEPS[step].title}
          </h1>
          <p className="text-base text-ink/65">{STEPS[step].sub}</p>
        </div>

        <div key={`o-${step}`} className="animate-rise" style={{ animationDelay: "60ms" }}>
          {step === 0 && (
            <div className="flex flex-col gap-3.5" role="radiogroup" aria-label="Your role">
              {ROLES.map((r) => {
                const Ico = Icon[r.icon];
                return (
                  <OptionCard
                    key={r.id}
                    role="radio"
                    selected={answers.role === r.id}
                    onClick={() => setAnswers((a) => ({ ...a, role: r.id }))}
                    leading={<Ico size={24} />}
                    title={r.title}
                    text={r.text}
                    control="radio"
                  />
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className={`grid gap-3.5 ${desktop ? "grid-cols-2" : "md:grid-cols-2"}`} role="radiogroup" aria-label="Team size">
              {TEAM_SIZES.map((t) => (
                <OptionCard
                  key={t.id}
                  role="radio"
                  selected={answers.teamSize === t.id}
                  onClick={() => setAnswers((a) => ({ ...a, teamSize: t.id }))}
                  leading={<span className="text-xs font-semibold">{t.badge}</span>}
                  title={t.title}
                  text={t.text}
                  control="radio"
                />
              ))}
            </div>
          )}

          {step === 2 && (
            <div className={`grid gap-3.5 ${desktop ? "grid-cols-2" : "md:grid-cols-2"}`} aria-label="Subscription categories">
              {CATEGORIES.map((c) => {
                const Ico = Icon[c.icon];
                return (
                  <OptionCard
                    key={c.id}
                    role="checkbox"
                    selected={answers.categories.includes(c.id)}
                    onClick={() => toggleCategory(c.id)}
                    leading={<Ico size={22} />}
                    title={c.title}
                    text={c.text}
                    control="checkbox"
                  />
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div className={`grid gap-3.5 ${desktop ? "grid-cols-2" : "md:grid-cols-2"}`} aria-label="Goals">
              {GOALS.map((g) => {
                const Ico = Icon[g.icon];
                const selected = answers.goals.includes(g.id);
                return (
                  <OptionCard
                    key={g.id}
                    role="checkbox"
                    selected={selected}
                    disabled={!selected && answers.goals.length >= MAX_GOALS}
                    onClick={() => toggleGoal(g.id)}
                    leading={<Ico size={22} />}
                    title={g.title}
                    text={g.text}
                    control="checkbox"
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="min-h-4 flex-1" />

        <div className={`flex items-center ${step === 0 ? "justify-end" : "justify-between"}`}>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="flex h-[54px] items-center gap-2.5 rounded-[14px] border-[1.5px] border-ink/50 px-7 text-[15px] font-medium text-ink transition hover:border-violet hover:text-violet"
            >
              <Icon.ArrowLeft size={18} />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={next}
            disabled={!canContinue}
            className="flex h-[54px] items-center gap-2.5 rounded-[14px] bg-violet px-7 text-[15px] font-medium text-white shadow-[0_8px_20px_rgba(113,86,217,0.3)] transition hover:-translate-y-0.5 hover:bg-[#6447d1] hover:shadow-[0_12px_26px_rgba(113,86,217,0.38)] disabled:pointer-events-none disabled:opacity-50"
          >
            {last ? "Finish setup" : "Continue"}
            {last ? <Icon.Check size={18} /> : <Icon.ArrowRight size={18} />}
          </button>
        </div>
      </main>
    </div>
  );

  return <FitStage mobile={render(false)}>{render(true)}</FitStage>;
}

function OptionCard({
  selected,
  onClick,
  leading,
  title,
  text,
  control,
  role,
  disabled,
}: {
  selected: boolean;
  onClick: () => void;
  leading: React.ReactNode;
  title: string;
  text: string;
  control: "radio" | "checkbox";
  role: "radio" | "checkbox";
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`group flex w-full items-center gap-4 rounded-[20px] border-2 px-5 py-[17px] text-left transition duration-200 ${
        selected
          ? "border-violet bg-white/92 shadow-[0_8px_24px_rgba(113,86,217,0.22)]"
          : "border-white/90 bg-white/45 hover:border-violet/40 hover:bg-white/70"
      } ${disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer"}`}
    >
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-[14px] text-violet transition ${
          selected ? "bg-violet/20" : "bg-violet/12"
        }`}
      >
        {leading}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-base font-medium text-ink">{title}</span>
        <span className="text-[13px] text-ink/60">{text}</span>
      </span>
      {control === "radio" ? (
        <span
          className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
            selected ? "border-violet bg-violet" : "border-violet/50"
          }`}
        >
          <span className={`size-2 rounded-full bg-white transition ${selected ? "scale-100" : "scale-0"}`} />
        </span>
      ) : (
        <span
          className={`flex size-6 shrink-0 items-center justify-center rounded-[6px] border-2 transition ${
            selected ? "border-violet bg-violet text-white" : "border-violet/50 text-transparent"
          }`}
        >
          <Icon.Check size={14} />
        </span>
      )}
    </button>
  );
}
