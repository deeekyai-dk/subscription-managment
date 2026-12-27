"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/brand";
import { Bar, Button, Card, CardHeader, EmptyState, Modal, PageHeader, StatusPill, Toast, ViewAll } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { AssignModal } from "@/components/app/AssignModal";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { freeSeats, isCurrent, isIdle, liveSub, subForRequest } from "@/lib/people";
import { seatsUsed, timeAgo, type Subscription } from "@/lib/data";

const COLS = 12;
// Fewer seats -> more seats (share of the team that has the app).
const SHADES = ["var(--heat-0, #E4E0F3)", "var(--heat-1, #CBC1F2)", "var(--heat-2, #A796EA)", "var(--heat-3, #8C76DD)", "var(--heat-4, #7156D9)"];

export default function AssignmentsPage() {
  const { data, canEdit, reload, log, membership } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const [assign, setAssign] = useState<{ subIds: string[]; employeeIds: string[]; bulk: boolean } | null>(null);
  const [cell, setCell] = useState<{ team: string; sub: Subscription } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (params.get("assign") === "1") setAssign({ subIds: [], employeeIds: [], bulk: false });
  }, [params]);

  const people = data.employees.filter(isCurrent);
  const subs = data.subscriptions.filter(liveSub);
  const empTeam = useMemo(() => new Map(data.employees.map((e) => [e.id, e.department ?? "Other"])), [data.employees]);
  const totalSeats = data.assignments.filter((a) => subs.some((s) => s.id === a.subscription_id)).length;

  const map = useMemo(() => {
    const teams = new Map<string, number>();
    for (const e of people) teams.set(e.department ?? "Other", (teams.get(e.department ?? "Other") ?? 0) + 1);
    const cols = [...subs].sort((a, b) => seatsUsed(b.id, data.assignments) - seatsUsed(a.id, data.assignments)).slice(0, COLS);
    const count = new Map<string, number>();
    for (const a of data.assignments) {
      const k = `${empTeam.get(a.employee_id)}:${a.subscription_id}`;
      count.set(k, (count.get(k) ?? 0) + 1);
    }
    return { teams: [...teams.entries()].sort((a, b) => b[1] - a[1]), cols, count };
  }, [people, subs, data.assignments, empTeam]);

  const approved = data.requests.filter((r) => r.status === "approved");
  const pools = subs
    .map((s) => ({ s, free: freeSeats(s, data), used: seatsUsed(s.id, data.assignments) }))
    .filter((x) => x.free > 0)
    .sort((a, b) => b.free - a.free)
    .slice(0, 5);
  const weekAgo = Date.now() - 7 * 86400000;
  const recent = [...data.assignments].filter((a) => new Date(a.assigned_at).getTime() > weekAgo).sort((a, b) => b.assigned_at.localeCompare(a.assigned_at));

  async function setUp(reqId: string, sub: Subscription, empId: string, label: string) {
    setBusy(reqId);
    const sb = supabase();
    const exists = data.assignments.some((a) => a.subscription_id === sub.id && a.employee_id === empId);
    if (!exists) {
      const { error } = await sb.from("assignments").insert({ company_id: membership.company_id, subscription_id: sub.id, employee_id: empId, last_used_at: null });
      if (error) {
        setBusy(null);
        return setToast(error.message);
      }
    }
    await sb.from("access_requests").update({ status: "done", subscription_id: sub.id }).eq("id", reqId);
    await log("add", "Subscription assigned", label);
    await reload();
    setBusy(null);
    setToast(`${label} set up`);
  }

  return (
    <>
      <PageHeader
        title="Assignments"
        subtitle={subs.length ? `Who has access to what. ${totalSeats.toLocaleString("en-IN")} seats assigned across ${subs.length} tools.` : "Who has access to what."}
        actions={
          canEdit && (
            <>
              <Button variant="secondary" icon={<Icon.Users size={18} />} onClick={() => setAssign({ subIds: [], employeeIds: [], bulk: true })}>
                Bulk assign
              </Button>
              <Button icon={<Icon.List size={18} />} onClick={() => setAssign({ subIds: [], employeeIds: [], bulk: false })}>
                Assign subscription
              </Button>
            </>
          )
        }
      />

      <SampleDataBanner />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardHeader icon={<Icon.List size={20} />} title="Access map" subtitle="Seats per team, per app. Tap a cell to see people." />
          <span className="flex items-center gap-1.5 text-[12px] text-muted">
            Fewer seats
            {SHADES.map((c) => (
              <span key={c} className="h-3 w-5 rounded-[4px]" style={{ background: c }} />
            ))}
            More
          </span>
        </div>
        {map.cols.length === 0 || map.teams.length === 0 ? (
          <EmptyState icon={<Icon.List size={22} />} title="Nothing to map yet" text="Add subscriptions and people, then assign seats to see who has what." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-separate border-spacing-1.5">
              <thead>
                <tr>
                  <th className="w-[150px]" />
                  {map.cols.map((s) => (
                    <th key={s.id} className="pb-1" title={s.name}>
                      <span className="flex justify-center">
                        <VendorMark vendor={s.vendor} name={s.name} size={28} />
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {map.teams.map(([team, size]) => (
                  <tr key={team}>
                    <th className="pr-2 text-left align-middle font-normal">
                      <span className="block text-[15px] font-semibold text-ink">{team}</span>
                      <span className="block text-[12px] text-muted">
                        {size} {size === 1 ? "person" : "people"}
                      </span>
                    </th>
                    {map.cols.map((s) => {
                      const n = map.count.get(`${team}:${s.id}`) ?? 0;
                      const share = n / Math.max(1, size);
                      const shade = SHADES[Math.min(4, Math.floor(share * 5))];
                      return (
                        <td key={s.id} className="p-0">
                          <button
                            type="button"
                            onClick={() => setCell({ team, sub: s })}
                            aria-label={`${team}, ${s.name}: ${n} seats`}
                            className="flex h-[38px] w-full min-w-[56px] items-center justify-center rounded-[8px] text-[14px] font-semibold transition hover:ring-2 hover:ring-violet/40"
                            style={n ? { background: shade, color: share >= 0.4 ? "#fff" : "var(--heat-ink, #5B45C2)" } : { background: "var(--heat-empty, rgba(216,213,231,0.6))", color: "var(--color-muted)" }}
                          >
                            {n || "–"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            icon={<Icon.Renew size={20} />}
            color="orange"
            title="Pending setup"
            subtitle="Approved, waiting to be set up"
            action={approved.length ? <StatusPill tone="orange">{approved.length}</StatusPill> : undefined}
          />
          {approved.length === 0 ? (
            <p className="py-2 text-[13px] text-muted">Nothing to set up. Approve access requests on the Employees page and they land here.</p>
          ) : (
            approved.slice(0, 3).map((r) => {
              const e = data.employees.find((x) => x.id === r.employee_id);
              const sub = subForRequest(r.tool_name, r.subscription_id, data.subscriptions);
              const tool = sub?.name ?? r.tool_name ?? "App";
              return (
                <div key={r.id} className="flex flex-col gap-2.5 rounded-[14px] border border-white bg-white/70 p-3.5">
                  <div className="flex items-center gap-3">
                    <VendorMark vendor={sub?.vendor} name={tool} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink">{tool}</span>
                      <span className="block truncate text-[12px] text-muted">for {e?.full_name ?? "someone"}</span>
                    </span>
                    {canEdit &&
                      (sub && e ? (
                        <Button className="!h-8 !px-3 !text-[13px]" disabled={busy === r.id} onClick={() => setUp(r.id, sub, e.id, `${tool} → ${e.full_name}`)}>
                          {busy === r.id ? "…" : "Set up"}
                        </Button>
                      ) : (
                        <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" onClick={() => router.push("/subscriptions?new=1")}>
                          Add app
                        </Button>
                      ))}
                  </div>
                  <Steps />
                </div>
              );
            })
          )}
        </Card>

        <Card>
          <CardHeader icon={<Icon.Ticket size={20} />} color="teal" title="Seat pools" subtitle="Free seats ready to hand out" action={<ViewAll href="/subscriptions">Buy seats</ViewAll>} />
          {pools.length === 0 ? (
            <p className="py-2 text-[13px] text-muted">Every paid seat is handed out.</p>
          ) : (
            pools.map(({ s, free, used }) => {
              const pct = (used / Math.max(1, s.seats_total)) * 100;
              return (
                <button key={s.id} type="button" disabled={!canEdit} onClick={() => setAssign({ subIds: [s.id], employeeIds: [], bulk: false })} className="flex items-center gap-3 text-left">
                  <VendorMark vendor={s.vendor} name={s.name} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold text-ink">{s.name}</span>
                      <span className={`shrink-0 text-[12px] font-semibold ${pct < 50 ? "text-[#C75C0A]" : "text-[#16996A]"}`}>{free} free</span>
                    </span>
                    <Bar pct={pct} color={pct < 50 ? "#F5902A" : pct > 85 ? "#7156D9" : "#0DA699"} height={5} />
                  </span>
                </button>
              );
            })
          )}
        </Card>

        <Card>
          <CardHeader icon={<Icon.Users size={20} />} color="coral" title="Recently assigned" subtitle="Last 7 days" />
          {recent.length === 0 ? (
            <p className="py-2 text-[13px] text-muted">No new seats this week.</p>
          ) : (
            recent.slice(0, 5).map((a) => {
              const e = data.employees.find((x) => x.id === a.employee_id);
              const s = data.subscriptions.find((x) => x.id === a.subscription_id);
              if (!e || !s) return null;
              return (
                <div key={a.id} className="flex items-center gap-3">
                  <Avatar name={e.full_name} size={34} ring={false} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{e.full_name}</span>
                    <span className="flex items-center gap-1.5 truncate text-[12px] text-muted">
                      <VendorMark vendor={s.vendor} name={s.name} size={14} />
                      {s.name}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] text-muted">{timeAgo(a.assigned_at)}</span>
                </div>
              );
            })
          )}
        </Card>
      </div>

      {cell && <CellModal team={cell.team} sub={cell.sub} onClose={() => setCell(null)} onAssign={(ids) => {
        setCell(null);
        setAssign({ subIds: [cell.sub.id], employeeIds: ids, bulk: false });
      }} onToast={setToast} />}
      <AssignModal
        open={!!assign}
        bulk={assign?.bulk}
        subIds={assign?.subIds ?? []}
        employeeIds={assign?.employeeIds ?? []}
        onClose={() => {
          setAssign(null);
          if (params.get("assign")) router.replace("/assignments");
        }}
        onDone={setToast}
      />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function Steps() {
  return (
    <span className="flex items-center gap-1.5 text-[11px] font-medium">
      <span className="flex items-center gap-1 text-violet">
        <span className="size-1.5 rounded-full bg-violet" /> Requested
      </span>
      <span className="h-px w-5 bg-violet" />
      <span className="flex items-center gap-1 text-violet">
        <span className="size-1.5 rounded-full bg-violet" /> Approved
      </span>
      <span className="h-px w-5 bg-ink/15" />
      <span className="flex items-center gap-1 text-muted">
        <span className="size-1.5 rounded-full bg-ink/25" /> Set up
      </span>
    </span>
  );
}

function CellModal({ team, sub, onClose, onAssign, onToast }: { team: string; sub: Subscription; onClose: () => void; onAssign: (ids: string[]) => void; onToast: (m: string) => void }) {
  const { data, canEdit, reload, log } = useWorkspace();
  const [busy, setBusy] = useState<string | null>(null);
  const inTeam = data.employees.filter((e) => isCurrent(e) && (e.department ?? "Other") === team);
  const seats = data.assignments.filter((a) => a.subscription_id === sub.id && inTeam.some((e) => e.id === a.employee_id));
  const without = inTeam.filter((e) => !seats.some((a) => a.employee_id === e.id));

  async function remove(id: string, name: string) {
    setBusy(id);
    const { error } = await supabase().from("assignments").delete().eq("id", id);
    if (error) {
      setBusy(null);
      return onToast(error.message);
    }
    await log("remove", "Seat removed", `${name} · ${sub.name}`);
    await reload();
    setBusy(null);
    onToast(`${name} removed from ${sub.name}`);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`${sub.name} · ${team}`}
      subtitle={`${seats.length} of ${inTeam.length} people have a seat`}
      footer={
        canEdit && without.length > 0 ? (
          <Button icon={<Icon.Plus size={16} />} onClick={() => onAssign(without.map((e) => e.id))}>
            Give the other {without.length} a seat
          </Button>
        ) : undefined
      }
    >
      {seats.length === 0 ? (
        <p className="rounded-[12px] bg-white/60 px-4 py-6 text-center text-[13px] text-muted">No one in {team} has {sub.name} yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-ink/6 rounded-[14px] bg-white/70">
          {seats.map((a) => {
            const e = inTeam.find((x) => x.id === a.employee_id)!;
            const idle = isIdle(a.last_used_at);
            return (
              <li key={a.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <Avatar name={e.full_name} size={30} ring={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-ink">{e.full_name}</span>
                  <span className={`block text-[12px] ${idle ? "text-[#C75C0A]" : "text-muted"}`}>
                    {a.last_used_at ? `used ${timeAgo(a.last_used_at)}` : "never used"}
                    {idle ? " · idle" : ""}
                  </span>
                </span>
                {canEdit && (
                  <button type="button" aria-label={`Remove ${e.full_name}`} disabled={busy === a.id} onClick={() => remove(a.id, e.full_name)} className="rounded-md p-1 text-ink/40 hover:bg-ink/5 hover:text-[#DB334D]">
                    <Icon.X size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
