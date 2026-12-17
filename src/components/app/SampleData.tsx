"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button, card } from "@/components/app/ui";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";

/** Shown while a workspace has no subscriptions: offers to fill it with sample data. */
export function SampleDataBanner({ onAdd }: { onAdd?: () => void }) {
  const { data, isAdmin, membership, reload } = useWorkspace();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (data.subscriptions.length > 0) return null;

  async function load() {
    setBusy(true);
    setErr(null);
    const { error } = await supabase().rpc("load_sample_data", { p_company: membership.company_id });
    if (error) setErr(error.message);
    await reload();
    setBusy(false);
  }

  return (
    <div className={`${card} flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center`} style={{ background: "linear-gradient(135deg,rgba(255,255,255,.75),rgba(198,255,0,.25))" }}>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-violet text-white">
        <Icon.Sparkles size={22} />
      </span>
      <div className="flex-1">
        <p className="text-[16px] font-bold text-ink">Your workspace is empty</p>
        <p className="text-[13px] text-ink-2">
          Add your first subscription{isAdmin ? ", import a CSV, or load sample data to explore how Subnex works. You can clear sample data later in Settings." : ". Ask an admin to import your company’s tools."}
        </p>
        {err && <p className="mt-1 text-[13px] text-[#DB334D]">{err}</p>}
      </div>
      <div className="flex flex-wrap gap-2.5">
        {onAdd && (
          <Button variant="secondary" icon={<Icon.Plus size={16} />} onClick={onAdd}>
            Add subscription
          </Button>
        )}
        {isAdmin && (
          <Button onClick={load} disabled={busy} icon={<Icon.Sparkles size={16} />}>
            {busy ? "Loading…" : "Load sample data"}
          </Button>
        )}
      </div>
    </div>
  );
}
