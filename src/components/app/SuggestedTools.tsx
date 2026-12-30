"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Card, CardHeader } from "@/components/app/ui";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { suggestTools } from "@/lib/partners";

const SHOW = 2;

function readHidden(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Tools for jobs the company has nothing for, with a plain note on whether Subnex earns from each link. */
export function SuggestedTools() {
  const { data } = useWorkspace();
  const key = `subnex.hidden-suggestions.${data.company.id}`;
  const [hidden, setHidden] = useState(() => readHidden(key));
  const all = useMemo(() => suggestTools(data), [data]);
  const shown = all.filter((s) => !hidden.includes(s.id)).slice(0, SHOW);
  if (!shown.length) return null;
  const paid = shown.some((s) => s.partners.some((p) => p.feeLink));

  function hide(id: string) {
    const next = [...hidden, id];
    setHidden(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  }

  return (
    <Card>
      <CardHeader icon={<Icon.Sparkles size={20} />} color="teal" title="Suggested tools" subtitle="Jobs none of your tools cover" />
      <p className="text-[12px] leading-4 text-ink-2">
        {paid
          ? "Subnex may earn a fee if you buy through a link marked “Paid link”. Fees never decide what we suggest."
          : "Subnex earns nothing from these links. If that changes, the link will say so."}
      </p>
      {shown.map((s) => (
        <div key={s.id} className="flex flex-col gap-2.5 rounded-[14px] border border-white bg-white/70 p-3.5">
          <div className="flex items-start justify-between gap-3">
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold text-ink">{s.title}</span>
              <span className="block text-[12px] text-muted">{s.reason}</span>
            </span>
            <button type="button" onClick={() => hide(s.id)} aria-label={`Hide ${s.title}`} title="Not needed" className="-m-1 shrink-0 rounded-lg p-1 text-muted hover:text-ink">
              <Icon.X size={16} />
            </button>
          </div>
          {s.partners.map((p) => (
            <div key={p.id} className="flex items-center gap-3">
              <VendorMark name={p.name} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-ink">{p.name}</span>
                {p.feeLink && <span className="block text-[12px] text-[#C75C0A]">Paid link</span>}
              </span>
              <a
                href={p.feeLink ?? p.site}
                target={p.sameTab ? undefined : "_blank"}
                rel={p.feeLink ? "sponsored noopener" : "noopener"}
                aria-label={`Visit ${p.name}${p.feeLink ? " (paid link)" : ""}`}
                className="inline-flex h-8 items-center justify-center whitespace-nowrap rounded-[12px] border border-white/90 bg-white/70 px-3 text-[13px] font-medium text-ink transition duration-200 hover:-translate-y-px hover:bg-white"
              >
                Visit site
              </a>
            </div>
          ))}
        </div>
      ))}
    </Card>
  );
}
