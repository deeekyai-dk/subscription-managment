"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/brand";
import { Bar, Button, Modal, StatusPill } from "@/components/app/ui";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import {
  IDLE_DAYS, daysUntil, fmtDate, idleAssignments, inr, monthlyCost, seatPrice, subState, timeAgo, yearlyCost, type Subscription,
} from "@/lib/data";

export function stateTone(s: Subscription) {
  const st = subState(s);
  return st === "expired" ? "red" : st === "expiring" ? "orange" : st === "cancelled" ? "gray" : "green";
}

export function stateLabel(s: Subscription) {
  const st = subState(s);
  if (st === "cancelled") return "Cancelled";
  if (st === "expired") return "Expired";
  if (st === "expiring") {
    const d = daysUntil(s.renewal_date)!;
    return d === 0 ? "Renews today" : `in ${d} ${d === 1 ? "day" : "days"}`;
  }
  return "Active";
}

export function SubscriptionDetail({
  sub,
  onClose,
  onEdit,
  onToast,
}: {
  sub: Subscription | null;
  onClose: () => void;
  onEdit: (s: Subscription) => void;
  onToast: (m: string) => void;
}) {
  const { data, canEdit, reload, log } = useWorkspace();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!sub) return null;

  const people = data.assignments
    .filter((a) => a.subscription_id === sub.id)
    .map((a) => ({ a, e: data.employees.find((e) => e.id === a.employee_id) }))
    .filter((x) => x.e)
    .sort((x, y) => (y.a.last_used_at ?? "").localeCompare(x.a.last_used_at ?? ""));
  const idle = idleAssignments(sub.id, data.assignments);
  const used = people.length;
  const invoices = data.invoices.filter((i) => i.subscription_id === sub.id).slice(0, 4);

  async function act(name: string, fn: () => Promise<{ error: { message: string } | null }>, msg: string, logTitle: string) {
    setBusy(name);
    const { error } = await fn();
    if (error) {
      setBusy(null);
      return onToast(error.message);
    }
    await log("info", logTitle, sub!.name);
    await reload();
    setBusy(null);
    onToast(msg);
  }

  const sb = supabase();

  return (
    <Modal
      open
      onClose={onClose}
      title={sub.name}
      subtitle={[sub.plan, sub.category, sub.department].filter(Boolean).join(" · ")}
      width={720}
      footer={
        canEdit ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            {confirmDelete ? (
              <span className="flex items-center gap-2 text-[13px] text-ink">
                Delete {sub.name} and its seat history?
                <Button
                  variant="danger"
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy("delete");
                    const { error } = await sb.from("subscriptions").delete().eq("id", sub.id);
                    if (error) {
                      setBusy(null);
                      return onToast(error.message);
                    }
                    await log("remove", "Subscription deleted", sub.name);
                    await reload();
                    onToast(`${sub.name} deleted`);
                    onClose();
                  }}
                >
                  Delete
                </Button>
                <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Keep
                </Button>
              </span>
            ) : (
              <Button variant="ghost" className="!text-[#DB334D]" icon={<Icon.Trash size={16} />} onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            )}
            <span className="flex gap-2">
              {sub.status === "cancelled" ? (
                <Button
                  variant="secondary"
                  disabled={busy !== null}
                  onClick={() => act("re", async () => sb.from("subscriptions").update({ status: "active" }).eq("id", sub.id), `${sub.name} reactivated`, "Subscription reactivated")}
                >
                  Reactivate
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  disabled={busy !== null}
                  onClick={() =>
                    act("cancel", async () => sb.from("subscriptions").update({ status: "cancelled", auto_renew: false }).eq("id", sub.id), `${sub.name} marked as cancelled`, "Subscription cancelled")
                  }
                >
                  Mark cancelled
                </Button>
              )}
              <Button icon={<Icon.Edit size={16} />} onClick={() => onEdit(sub)}>
                Edit
              </Button>
            </span>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <VendorMark vendor={sub.vendor} name={sub.name} size={52} />
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Cost", `${inr(sub.cost)}/${sub.billing_cycle === "yearly" ? "yr" : "mo"}`],
              ["Per month", inr(monthlyCost(sub))],
              ["Per year", inr(yearlyCost(sub))],
              ["Per seat", `${inr(seatPrice(sub))}/mo`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-[12px] bg-white/70 px-3 py-2">
                <p className="text-[11px] uppercase tracking-[0.06em] text-muted">{k}</p>
                <p className="text-[15px] font-semibold text-ink">{v}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3 text-[14px] sm:grid-cols-2">
          <Row k="Status" v={<StatusPill tone={stateTone(sub)}>{stateLabel(sub)}</StatusPill>} />
          <Row k="Next renewal" v={`${fmtDate(sub.renewal_date)}${sub.auto_renew ? " · auto-renews" : ""}`} />
          <Row k="Owner" v={sub.owner_name ?? "—"} />
          <Row k="Paid with" v={sub.payment_method ?? "—"} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[14px]">
            <span className="font-semibold text-ink">
              Seats {used} / {sub.seats_total}
            </span>
            <span className="text-muted">
              {idle.length} idle {IDLE_DAYS}+ days · {Math.max(0, sub.seats_total - used)} unassigned
            </span>
          </div>
          <Bar pct={(used / Math.max(1, sub.seats_total)) * 100} color={used / sub.seats_total > 0.9 ? "#ED7A1A" : "#7156D9"} />
        </div>

        <div className="max-h-[220px] overflow-y-auto rounded-[14px] bg-white/60">
          {people.length === 0 ? (
            <p className="px-4 py-5 text-center text-[13px] text-muted">Nobody is assigned yet. Assign people from Assignments.</p>
          ) : (
            <ul className="divide-y divide-ink/6">
              {people.map(({ a, e }) => {
                const isIdle = idle.some((x) => x.id === a.id);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-4 py-2">
                    <Avatar name={e!.full_name} size={28} ring={false} />
                    <span className="flex-1 truncate text-[13px] text-ink">{e!.full_name}</span>
                    <span className={`text-[12px] ${isIdle ? "text-[#C75C0A]" : "text-muted"}`}>
                      {a.last_used_at ? `used ${timeAgo(a.last_used_at)}` : "never used"}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        aria-label={`Remove ${e!.full_name}`}
                        className="text-ink/40 hover:text-[#DB334D]"
                        onClick={() => act("rm" + a.id, async () => sb.from("assignments").delete().eq("id", a.id), `${e!.full_name} removed from ${sub.name}`, "Seat removed")}
                      >
                        <Icon.X size={15} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {invoices.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] font-semibold text-ink">Recent invoices</p>
            {invoices.map((i) => (
              <div key={i.id} className="flex items-center justify-between text-[13px]">
                <span className="text-ink-2">
                  {i.number} · {fmtDate(i.issued_on)}
                </span>
                <span className="flex items-center gap-2">
                  <b className="font-semibold text-ink">{inr(i.amount)}</b>
                  <StatusPill tone={i.status === "paid" ? "green" : i.status === "failed" ? "red" : "violet"}>{i.status}</StatusPill>
                </span>
              </div>
            ))}
          </div>
        )}
        {sub.notes && <p className="rounded-[12px] bg-white/60 px-4 py-3 text-[13px] text-ink-2">{sub.notes}</p>}
      </div>
    </Modal>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[12px] bg-white/50 px-3.5 py-2.5">
      <span className="text-muted">{k}</span>
      <span className="text-right font-medium text-ink">{v}</span>
    </div>
  );
}
