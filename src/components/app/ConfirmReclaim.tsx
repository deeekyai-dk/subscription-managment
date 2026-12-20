"use client";

import { useState } from "react";
import { Button } from "@/components/app/ui";
import { IDLE_DAYS } from "@/lib/data";

export function ConfirmReclaim({ label, count, onCancel, onConfirm }: { label: string; count: number; onCancel: () => void; onConfirm: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-center justify-center bg-[#1E1A2E]/35 p-6" onMouseDown={onCancel}>
      <div role="alertdialog" aria-label="Reclaim idle seats" onMouseDown={(e) => e.stopPropagation()} className="animate-modal w-full max-w-[420px] rounded-[20px] bg-[#F6F4FD] p-6 shadow-2xl">
        <p className="text-[18px] font-bold text-ink">Reclaim {count} idle {count === 1 ? "seat" : "seats"}?</p>
        <p className="mt-2 text-[14px] text-ink-2">
          People who haven’t used {label} in {IDLE_DAYS}+ days lose their seat. You can assign it again any time from Assignments. Remember to lower the seat count with the vendor to actually save.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            disabled={busy || count === 0}
            onClick={async () => {
              setBusy(true);
              await onConfirm();
              setBusy(false);
            }}
          >
            {busy ? "Reclaiming…" : "Reclaim seats"}
          </Button>
        </div>
      </div>
    </div>
  );
}
