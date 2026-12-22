"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { LetterTile } from "@/components/brand";
import { AuthShell, BackLink, GlassCard, JOIN_PANEL, JOIN_STEPS, Notice, Panel, Pill, StepList, TextLink } from "@/components/auth/ui";
import { PanelCompany, membersLabel } from "@/components/auth/CompanyBits";
import { supabase } from "@/lib/supabase/client";
import { applyChosenRole, friendlyError, rememberStep } from "@/lib/flow";
import { useMe } from "@/lib/useMe";

type Match = { id: string; name: string; domain: string | null; member_count: number };
const LEN = 8;

export default function JoinCodePage() {
  const router = useRouter();
  const { me } = useMe();
  const [chars, setChars] = useState<string[]>(Array(LEN).fill(""));
  const [match, setMatch] = useState<Match | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const code = chars.join("");

  useEffect(() => rememberStep("/onboarding/code"), []);

  useEffect(() => {
    if (code.length < LEN) return setMatch(undefined);
    let alive = true;
    supabase()
      .rpc("lookup_join_code", { p_code: `${code.slice(0, 4)}-${code.slice(4)}` })
      .then(({ data }: { data: Match[] | null }) => alive && setMatch(data?.[0] ?? null));
    return () => {
      alive = false;
    };
  }, [code]);

  function setAt(i: number, v: string) {
    const clean = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length > 1) {
      const arr = clean.slice(0, LEN).split("");
      setChars(Array(LEN).fill("").map((_, k) => arr[k] ?? ""));
      refs.current[Math.min(arr.length, LEN - 1)]?.focus();
      return;
    }
    const c = [...chars];
    c[i] = clean;
    setChars(c);
    if (clean && i < LEN - 1) refs.current[i + 1]?.focus();
  }

  async function join() {
    setError(null);
    if (!match) return setError(code.length < LEN ? "Enter the full 8-character code." : "That code doesn’t match any company. Check it with your IT admin.");
    setBusy(true);
    const { data: cid, error } = await supabase().rpc("join_with_code", { p_code: `${code.slice(0, 4)}-${code.slice(4)}` });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    if (cid) await applyChosenRole(cid as string);
    router.replace("/dashboard");
  }

  const box = (i: number) => (
    <input
      key={i}
      ref={(el) => {
        refs.current[i] = el;
      }}
      value={chars[i]}
      onChange={(e) => setAt(i, e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Backspace" && !chars[i] && i > 0) refs.current[i - 1]?.focus();
        if (e.key === "Enter") join();
      }}
      aria-label={`Code character ${i + 1}`}
      autoFocus={i === 0}
      autoCapitalize="characters"
      className={`h-[64px] w-full min-w-0 rounded-[14px] border bg-white/95 text-center text-[26px] font-semibold text-ink outline-none transition focus:border-[1.5px] focus:border-violet focus:shadow-[0_0_0_4px_rgba(113,86,217,0.14)] sm:h-[72px] ${
        chars[i] ? "border-violet/50" : "border-[#c8c4c4]/90"
      }`}
    />
  );

  return (
    <AuthShell
      onSubmit={join}
      eyebrow="Step 4 of 4"
      progress={{ step: 4, total: 4 }}
      topRight={<BackLink href="/onboarding/join" />}
      title="Enter your company code"
      subtitle="Ask your IT admin for it. Admins find it in Settings under Team."
      footerLeft={
        <span className="text-[14px] text-ink/60">
          No code? <TextLink href="/onboarding/join">Request to join instead</TextLink>
        </span>
      }
      primary={{ label: match ? `Join ${match.name}` : "Join company", submit: true, loading: busy, disabled: !match }}
      panel={
        <Panel {...JOIN_PANEL} footnote={me ? `Signed in as ${me.email}` : undefined}>
          {match ? (
            <PanelCompany
              company={match}
              note={
                <>
                  <Icon.Key size={13} className="text-violet" /> Code {code.slice(0, 4)}-{code.slice(4)} matches
                </>
              }
            />
          ) : (
            <GlassCard label="Where’s the code?">
              <p className="text-[14px] leading-6 text-ink/80">Admins find it in Settings under Team. It looks like ACME-4821.</p>
            </GlassCard>
          )}
          <StepList steps={JOIN_STEPS} current={4} />
        </Panel>
      }
    >
      {error && <Notice>{error}</Notice>}
      <div className="flex items-center gap-2 sm:gap-3">
        {[0, 1, 2, 3].map(box)}
        <span className="h-0.5 w-4 shrink-0 bg-ink/30" />
        {[4, 5, 6, 7].map(box)}
      </div>
      {match && (
        <div className="flex items-center gap-3.5 rounded-[18px] border border-violet bg-white/90 px-[18px] py-4 shadow-[0_10px_24px_rgba(113,86,217,0.12)]">
          <LetterTile name={match.name} size={48} radius={12} />
          <span className="flex flex-1 flex-col">
            <span className="text-[17px] font-semibold text-ink">{match.name}</span>
            <span className="text-[13px] text-ink/60">{membersLabel(match)}</span>
          </span>
          <Pill tone="green">
            <Icon.Check size={12} strokeWidth={2.6} /> Code matches
          </Pill>
        </div>
      )}
      {match === null && <Notice>That code doesn’t match any company. Check it with your IT admin.</Notice>}
      <p className="flex items-center gap-2 text-[13px] text-ink/60">
        <Icon.Shield size={16} className="text-violet" /> Joining with a code skips the approval step.
      </p>
    </AuthShell>
  );
}
