"use client";

import type { ReactNode } from "react";
import { AvatarStack, LetterTile } from "@/components/brand";
import { GlassCard } from "@/components/auth/ui";

export type CompanyInfo = { name: string; domain: string | null; member_count: number };

export function membersLabel(c: CompanyInfo) {
  const n = Number(c.member_count);
  return `${c.domain ? c.domain + " · " : ""}${n} ${n === 1 ? "member" : "members"}`;
}

/** Company summary used inside the right panel. */
export function PanelCompany({ company, note, names = [] }: { company: CompanyInfo; note: ReactNode; names?: string[] }) {
  return (
    <GlassCard>
      <div className="flex items-center gap-3">
        <LetterTile name={company.name} size={36} />
        <span className="flex flex-col">
          <span className="text-[15px] font-semibold text-ink">{company.name}</span>
          <span className="text-[12px] text-ink/60">{membersLabel(company)}</span>
        </span>
      </div>
      <div className="flex items-center gap-2.5 text-[12px] text-ink/70">
        {names.length > 0 && <AvatarStack names={names} size={22} />}
        {note}
      </div>
    </GlassCard>
  );
}
