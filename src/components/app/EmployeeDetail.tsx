"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/brand";
import { Button, Modal, StatusPill } from "@/components/app/ui";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { seatsOf } from "@/lib/people";
import { IDLE_DAYS, fmtDate, inr, timeAgo, toISODate, today, type Employee } from "@/lib/data";

export function employeeStatus(e: Employee, unused = 0): { tone: "green" | "violet" | "orange" | "red" | "gray"; label: string } {
  if (e.status === "left") return { tone: "gray", label: `Left ${fmtDate(e.end_date, { month: "short", day: "numeric" })}` };
  if (e.status === "leaving") return { tone: "red", label: e.end_date ? `Leaving ${fmtDate(e.end_date, { month: "short", day: "numeric" })}` : "Leaving" };
  if (e.status === "joining") return { tone: "violet", label: e.start_date ? `Joining ${fmtDate(e.start_date, { month: "short", day: "numeric" })}` : "Joining" };
  if (unused > 0) return { tone: "orange", label: `${unused} unused ${unused === 1 ? "app" : "apps"}` };
  return { tone: "green", label: "Active" };
}

export function EmployeeDetail({
  emp,
  onClose,
  onEdit,
  onAssign,
  onToast,
}: {
  emp: Employee;
  onClose: () => void;
  onEdit: (e: Employee) => void;
  onAssign: (e: Employee) => void;
  onToast: (m: string) => void;
}) {
  const { data, canEdit, reload, log } = useWorkspace();
  const [confirm, setConfirm] = useState<"offboard" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const seats = seatsOf(emp.id, data);
  const cost = seats.reduce((t, x) => t + x.monthly, 0);
  const unused = seats.filter((x) => x.idle);
  const st = employeeStatus(emp, unused.length);
  const sb = supabase();

  async function run(fn: () => Promise<{ error: { message: string } | null }>, title: string, detail: string, msg: string, close = false) {
    setBusy(true);
    const { error } = await fn();
    if (error) {
      setBusy(false);
      return onToast(error.message);
    }
    await log(title.includes("removed") || title.includes("Offboard") ? "remove" : "info", title, detail);
    await reload();
    setBusy(false);
    setConfirm(null);
    onToast(msg);
    if (close) onClose();
  }

  const removeSeat = (id: string, app: string) => run(async () => await sb.from("assignments").delete().eq("id", id), "Seat removed", `${emp.full_name} · ${app}`, `${app} removed`);
  const offboard = () =>
    run(
      async () => {
        const r = await sb.from("assignments").delete().eq("employee_id", emp.id);
        if (r.error) return r;
        return await sb.from("employees").update({ status: "left", end_date: emp.end_date ?? toISODate(today()) }).eq("id", emp.id);
      },
      "Offboarded",
      `${emp.full_name} · ${seats.length} seats freed · ${inr(cost)}/mo`,
      `${emp.full_name} offboarded. ${seats.length} seats freed.`,
    );
  const del = () => run(async () => await sb.from("employees").delete().eq("id", emp.id), "Employee removed", emp.full_name, `${emp.full_name} removed`, true);

  return (
    <Modal
      open
      onClose={onClose}
      title={emp.full_name}
      subtitle={[emp.title, emp.department, emp.email].filter(Boolean).join(" · ")}
      width={640}
      footer={
        canEdit ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            {confirm ? (
              <>
                <span className="text-[13px] text-ink">
                  {confirm === "delete"
                    ? "Delete this person and all their seats? This can’t be undone."
                    : `Remove all ${seats.length} seats and mark ${emp.full_name.split(" ")[0]} as left?`}
                </span>
                <span className="flex gap-2">
                  <Button variant="secondary" onClick={() => setConfirm(null)}>
                    Keep
                  </Button>
                  <Button variant="danger" disabled={busy} onClick={confirm === "delete" ? del : offboard}>
                    {busy ? "Working…" : confirm === "delete" ? "Delete" : "Offboard"}
                  </Button>
                </span>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setConfirm("delete")} className="flex items-center gap-1.5 text-[14px] font-medium text-[#DB334D] hover:underline">
                  <Icon.Trash size={16} /> Delete
                </button>
                <span className="flex gap-2">
                  {emp.status !== "left" && (
                    <Button variant="secondary" onClick={() => setConfirm("offboard")}>
                      Offboard
                    </Button>
                  )}
                  <Button icon={<Icon.Edit size={16} />} onClick={() => onEdit(emp)}>
                    Edit
                  </Button>
                </span>
              </>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={emp.full_name} size={52} ring={false} />
          <div className="grid flex-1 grid-cols-3 gap-2.5">
            {[
              ["Apps", String(seats.length)],
              ["Cost / month", inr(cost)],
              [`Unused ${IDLE_DAYS}d+`, String(unused.length)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-[12px] bg-white/80 px-3 py-2">
                <p className="text-[11px] uppercase tracking-[0.06em] text-muted">{k}</p>
                <p className="text-[16px] font-semibold text-ink">{v}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
          <StatusPill tone={st.tone}>{st.label}</StatusPill>
          {emp.start_date && <span>Started {fmtDate(emp.start_date)}</span>}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-[15px] font-semibold text-ink">Apps</p>
          {canEdit && emp.status !== "left" && (
            <button type="button" onClick={() => onAssign(emp)} className="flex items-center gap-1 text-[14px] font-medium text-violet hover:underline">
              <Icon.Plus size={16} /> Add app
            </button>
          )}
        </div>
        {seats.length === 0 ? (
          <p className="rounded-[12px] bg-white/60 px-4 py-5 text-center text-[13px] text-muted">No apps yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-ink/6 rounded-[14px] bg-white/70">
            {seats.map(({ a, sub, monthly, idle }) => (
              <li key={a.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <VendorMark vendor={sub.vendor} name={sub.name} size={28} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-ink">{sub.name}</span>
                  <span className={`block text-[12px] ${idle ? "text-[#C75C0A]" : "text-muted"}`}>
                    {a.last_used_at ? `used ${timeAgo(a.last_used_at)}` : "never used"}
                    {idle ? " · idle" : ""}
                  </span>
                </span>
                <span className="text-[13px] font-medium text-ink">{inr(monthly)}</span>
                {canEdit && (
                  <button type="button" aria-label={`Remove ${sub.name}`} disabled={busy} onClick={() => removeSeat(a.id, sub.name)} className="rounded-md p-1 text-ink/40 hover:bg-ink/5 hover:text-[#DB334D]">
                    <Icon.X size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
