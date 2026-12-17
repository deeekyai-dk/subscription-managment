"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Bar, Button, Card, CardHeader, EmptyState, PageHeader, SearchBox, StatusPill, Toast, ViewAll, card } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { SubscriptionForm } from "@/components/app/SubscriptionForm";
import { SubscriptionDetail, stateLabel, stateTone } from "@/components/app/SubscriptionDetail";
import { CsvImport } from "@/components/app/CsvImport";
import { ConfirmReclaim } from "@/components/app/ConfirmReclaim";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import {
  IDLE_DAYS, downloadFile, fmtDate, idleAssignments, inr, inrShort, monthlyCost, seatsUsed, subState, toCSV, yearlyCost, type Subscription,
} from "@/lib/data";
import { findIdleSeats, findOverlaps } from "@/lib/insights";

type Filter = "all" | "active" | "expiring" | "expired" | "unused" | "cancelled";
const PAGE = 8;

export default function SubscriptionsPage() {
  const { data, canEdit, reload, log } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [reclaim, setReclaim] = useState<{ subIds: string[]; label: string } | null>(null);

  useEffect(() => {
    const o = params.get("open");
    if (o) setOpenId(o);
    if (params.get("new") === "1") setFormOpen(true);
  }, [params]);

  const live = data.subscriptions.filter((s) => s.status !== "cancelled");
  const spend = live.filter((s) => subState(s) !== "expired").reduce((a, s) => a + monthlyCost(s), 0);
  const yearly = live.filter((s) => subState(s) !== "expired").reduce((a, s) => a + yearlyCost(s), 0);
  const counts = {
    active: live.filter((s) => subState(s) === "active").length,
    expiring: live.filter((s) => subState(s) === "expiring").length,
    expired: live.filter((s) => subState(s) === "expired").length,
  };
  const expiredCost = live.filter((s) => subState(s) === "expired").reduce((a, s) => a + monthlyCost(s), 0);
  const idleSeats = useMemo(() => findIdleSeats(data), [data]);
  const idleTotal = idleSeats.reduce((a, x) => a + x.seats, 0);
  const idleCost = idleSeats.reduce((a, x) => a + x.monthly, 0);
  const overlaps = useMemo(() => findOverlaps(data.subscriptions), [data.subscriptions]);
  const overlapSave = overlaps.reduce((a, o) => a + o.saving, 0);
  const teams = new Set(live.map((s) => s.department).filter(Boolean)).size;
  const idleIds = new Set(idleSeats.filter((x) => x.idle > 0).map((x) => x.sub.id));

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data.subscriptions
      .filter((s) => {
        const st = subState(s);
        if (filter === "unused") return idleIds.has(s.id);
        if (filter === "cancelled") return st === "cancelled";
        if (filter !== "all" && st !== filter) return false;
        if (filter === "all" && st === "cancelled") return false;
        return true;
      })
      .filter((s) => !t || `${s.name} ${s.category} ${s.department} ${s.owner_name}`.toLowerCase().includes(t))
      .sort((a, b) => (a.renewal_date ?? "9999").localeCompare(b.renewal_date ?? "9999"));
  }, [data.subscriptions, filter, q, idleIds]);

  useEffect(() => setPage(1), [filter, q]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const open = data.subscriptions.find((s) => s.id === openId) ?? null;

  function exportCsv() {
    downloadFile(
      `subnex-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`,
      toCSV(
        rows.map((s) => ({
          name: s.name,
          plan: s.plan,
          category: s.category,
          department: s.department,
          billing_cycle: s.billing_cycle,
          cost: s.cost,
          monthly_cost: Math.round(monthlyCost(s)),
          seats: s.seats_total,
          seats_used: seatsUsed(s.id, data.assignments),
          renewal_date: s.renewal_date,
          status: stateLabel(s),
          owner: s.owner_name,
          payment_method: s.payment_method,
        })),
      ),
    );
  }

  async function doReclaim() {
    if (!reclaim) return;
    const ids = data.assignments.filter((a) => reclaim.subIds.includes(a.subscription_id) && idleAssignments(a.subscription_id, [a]).length).map((a) => a.id);
    if (ids.length) {
      const { error } = await supabase().from("assignments").delete().in("id", ids);
      if (error) return setToast(error.message);
    }
    await log("remove", "Idle seats reclaimed", `${ids.length} seats · ${reclaim.label}`);
    await reload();
    setToast(`${ids.length} idle ${ids.length === 1 ? "seat" : "seats"} reclaimed`);
    setReclaim(null);
  }

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: live.length },
    { id: "active", label: "Active", count: counts.active },
    { id: "expiring", label: "Expiring", count: counts.expiring },
    { id: "expired", label: "Expired", count: counts.expired },
    { id: "unused", label: "Unused seats", count: idleIds.size },
  ];
  if (data.subscriptions.some((s) => s.status === "cancelled"))
    tabs.push({ id: "cancelled", label: "Cancelled", count: data.subscriptions.filter((s) => s.status === "cancelled").length });

  return (
    <>
      <PageHeader
        title="Subscriptions"
        subtitle={
          live.length
            ? `${live.length} tools across ${teams || 1} ${teams === 1 ? "team" : "teams"}.${overlaps.length ? ` ${overlaps.length} ${overlaps.length === 1 ? "overlap" : "overlaps"} could save ${inr(overlapSave)} a month.` : ""}`
            : "Every tool your company pays for, in one list."
        }
        actions={
          <>
            {canEdit && (
              <Button variant="secondary" icon={<Icon.Upload size={18} />} onClick={() => setImportOpen(true)}>
                Import CSV
              </Button>
            )}
            <Button variant="secondary" icon={<Icon.Report size={18} />} onClick={exportCsv} disabled={!rows.length}>
              Export
            </Button>
            {canEdit && (
              <Button
                icon={<Icon.Ticket size={18} />}
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                Add subscription
              </Button>
            )}
          </>
        }
      />

      <SampleDataBanner onAdd={canEdit ? () => setFormOpen(true) : undefined} />

      <div className="grid gap-4 lg:grid-cols-[360fr_780fr]">
        <div
          className="relative flex flex-col gap-3 overflow-hidden rounded-[20px] border border-white/35 p-5 text-white shadow-[0_12px_24px_-6px_rgba(113,86,217,0.35)]"
          style={{ background: "linear-gradient(135deg,#7156D9,#A68AF8)" }}
        >
          <span className="pointer-events-none absolute -right-8 -top-16 size-[150px] rounded-full bg-white/12" />
          <span className="pointer-events-none absolute -bottom-10 right-2 size-[80px] rounded-full bg-white/10" />
          <span className="relative flex items-center gap-2.5 text-[15px] font-semibold">
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-white/92 text-violet">
              <Icon.Card size={20} />
            </span>
            Monthly spend
          </span>
          <span className="relative text-[32px] font-bold leading-10">{inr(spend)}</span>
          <span className="relative text-[13px] text-white/85">
            {inrShort(yearly)} a year across {live.length} {live.length === 1 ? "subscription" : "subscriptions"}
          </span>
        </div>
        <div className={`${card} flex flex-col justify-center gap-4 p-5`}>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              ["#C6FF00", "Active", counts.active, live.length ? `${Math.round((counts.active / live.length) * 100)}% of all tools` : "—"],
              ["#00DCC5", "Expiring soon", counts.expiring, "in the next 30 days"],
              ["#FF4F79", "Expired", counts.expired, `${inr(expiredCost)}/mo at risk`],
              ["#F5902A", "Unused seats", idleTotal, `${inr(idleCost)} / month`],
            ].map(([c, l, n, sub]) => (
              <div key={l as string} className="flex flex-col gap-1">
                <span className="flex items-center gap-2 text-[13px] text-ink-2">
                  <span className="size-2 rounded-full" style={{ background: c as string }} />
                  {l}
                </span>
                <span className="text-[24px] font-bold text-ink">{n}</span>
                <span className="text-[12px] text-muted">{sub}</span>
              </div>
            ))}
          </div>
          <div className="flex h-2 gap-1.5 overflow-hidden rounded-full">
            {live.length === 0 ? (
              <span className="flex-1 bg-[#D8D5E7]" />
            ) : (
              <>
                <span className="rounded-full bg-lime" style={{ flex: counts.active || 0.0001 }} />
                <span className="rounded-full bg-[#00DCC5]" style={{ flex: counts.expiring || 0.0001 }} />
                <span className="rounded-full bg-[#FF4F79]" style={{ flex: counts.expired || 0.0001 }} />
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[760fr_380fr]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardHeader icon={<Icon.Ticket size={20} />} title="All subscriptions" subtitle="Sorted by next renewal" />
            <div className="w-full sm:w-[200px]">
              <SearchBox value={q} onChange={setQ} placeholder="Search apps" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={filter === t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[14px] transition ${
                  filter === t.id ? "border-ink bg-ink text-white" : "border-white bg-white/70 text-ink hover:bg-white"
                }`}
              >
                {t.label}
                <span className={`text-[12px] font-semibold ${filter === t.id ? "text-lime" : "text-muted"}`}>{t.count}</span>
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <EmptyState
              icon={<Icon.Ticket size={22} />}
              title={q || filter !== "all" ? "No subscriptions match" : "No subscriptions yet"}
              text={q || filter !== "all" ? "Try a different search or filter." : "Add your first subscription or import a CSV."}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-ink/8 text-left text-[11px] uppercase tracking-[0.06em] text-muted">
                    <th className="py-2 font-medium">Application</th>
                    <th className="py-2 font-medium">Seats used</th>
                    <th className="py-2 font-medium">Cost / mo</th>
                    <th className="py-2 font-medium">Renews</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {shown.map((s) => {
                    const used = seatsUsed(s.id, data.assignments);
                    const pct = (used / Math.max(1, s.seats_total)) * 100;
                    const idle = idleAssignments(s.id, data.assignments).length;
                    const st = subState(s);
                    const lowUse = st === "active" && used > 0 && idle / used > 0.5;
                    return (
                      <tr key={s.id} className="cursor-pointer hover:bg-white/40" onClick={() => setOpenId(s.id)}>
                        <td className="py-2 pr-3">
                          <span className="flex items-center gap-3">
                            <VendorMark vendor={s.vendor} name={s.name} size={32} />
                            <span className="min-w-0">
                              <span className="block truncate text-[15px] font-semibold text-ink">{s.name}</span>
                              <span className="block truncate text-[13px] text-muted">{s.category ?? s.department}</span>
                            </span>
                          </span>
                        </td>
                        <td className="w-[150px] py-2 pr-4">
                          <span className="text-[13px] text-ink">
                            {used} / {s.seats_total}
                          </span>
                          <Bar pct={pct} color={used === 0 ? "#ED7A1A" : pct > 70 ? "#7156D9" : "#0DA699"} height={4} />
                        </td>
                        <td className="py-2 text-[15px] font-semibold text-ink">{inr(monthlyCost(s))}</td>
                        <td className="py-2 text-[14px] text-ink-2">{fmtDate(s.renewal_date, { month: "short", day: "numeric" })}</td>
                        <td className="py-2">
                          {used === 0 && st === "active" && s.seats_total > 0 ? (
                            <StatusPill tone="red">No logins</StatusPill>
                          ) : lowUse ? (
                            <StatusPill tone="orange">Low usage</StatusPill>
                          ) : (
                            <StatusPill tone={stateTone(s)}>{stateLabel(s)}</StatusPill>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > 0 && (
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-[13px] text-muted">
                Showing {shown.length} of {rows.length} {rows.length === 1 ? "subscription" : "subscriptions"}
              </span>
              {pages > 1 && (
                <span className="flex gap-1.5">
                  <PageBtn disabled={page === 1} onClick={() => setPage(page - 1)} label="Previous page">
                    ‹
                  </PageBtn>
                  {Array.from({ length: pages }, (_, i) => i + 1)
                    .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
                    .map((n, i, arr) => (
                      <span key={n} className="flex gap-1.5">
                        {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
                        <PageBtn active={n === page} onClick={() => setPage(n)} label={`Page ${n}`}>
                          {n}
                        </PageBtn>
                      </span>
                    ))}
                  <PageBtn disabled={page === pages} onClick={() => setPage(page + 1)} label="Next page">
                    ›
                  </PageBtn>
                </span>
              )}
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader
              icon={<Icon.List size={20} />}
              color="coral"
              title="Overlapping tools"
              subtitle="Same job, paid twice"
              action={overlapSave > 0 ? <StatusPill tone="red">{inrShort(overlapSave)} / mo</StatusPill> : undefined}
            />
            {overlaps.length === 0 ? (
              <p className="py-3 text-[13px] text-muted">No overlaps found. Each job has one tool.</p>
            ) : (
              overlaps.slice(0, 3).map((o) => (
                <div key={o.id} className="flex flex-col gap-2.5 rounded-[14px] border border-white bg-white/70 p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex -space-x-1.5">
                      {o.subs.slice(0, 3).map((s) => (
                        <span key={s.id} className="rounded-[8px] ring-2 ring-white">
                          <VendorMark vendor={s.vendor} name={s.name} size={24} />
                        </span>
                      ))}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-ink">{o.title}</span>
                      <span className="block truncate text-[12px] text-muted">{o.subs.map((s) => s.name.split(" ")[0]).join(", ")}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-ink-2">
                      Save up to <b className="font-semibold text-[#16996A]">{inr(o.saving)}/mo</b>
                    </span>
                    <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" onClick={() => router.push(`/savings#overlap-${o.id}`)}>
                      Review
                    </Button>
                  </div>
                </div>
              ))
            )}
          </Card>
          <Card>
            <CardHeader
              icon={<Icon.Users size={20} />}
              color="orange"
              title="Unused licenses"
              subtitle={`No login in ${IDLE_DAYS}+ days`}
              action={
                canEdit && idleSeats.some((x) => x.idle > 0) ? (
                  <ViewAll onClick={() => setReclaim({ subIds: idleSeats.map((x) => x.sub.id), label: "all apps" })}>Reclaim all</ViewAll>
                ) : undefined
              }
            />
            {idleSeats.length === 0 ? (
              <p className="py-3 text-[13px] text-muted">Every paid seat is in use.</p>
            ) : (
              idleSeats.slice(0, 3).map((x) => (
                <div key={x.sub.id} className="flex items-center gap-3">
                  <VendorMark vendor={x.sub.vendor} name={x.sub.name} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink">{x.sub.name}</span>
                    <span className="block text-[12px] text-muted">
                      {x.seats} {x.seats === 1 ? "seat" : "seats"} idle · {inr(x.monthly)}/mo
                    </span>
                  </span>
                  {canEdit && x.idle > 0 ? (
                    <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" onClick={() => setReclaim({ subIds: [x.sub.id], label: x.sub.name })}>
                      Reclaim
                    </Button>
                  ) : (
                    <span className="text-[12px] text-muted">{x.unassigned} free</span>
                  )}
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      <SubscriptionForm open={formOpen} edit={editing} onClose={() => setFormOpen(false)} onSaved={setToast} />
      <CsvImport kind="subscriptions" open={importOpen} onClose={() => setImportOpen(false)} onDone={setToast} />
      {open && (
        <SubscriptionDetail
          sub={open}
          onClose={() => {
            setOpenId(null);
            if (params.get("open")) router.replace("/subscriptions");
          }}
          onEdit={(s) => {
            setOpenId(null);
            setEditing(s);
            setFormOpen(true);
          }}
          onToast={setToast}
        />
      )}
      {reclaim && (
        <ConfirmReclaim label={reclaim.label} count={data.assignments.filter((a) => reclaim.subIds.includes(a.subscription_id) && idleAssignments(a.subscription_id, [a]).length).length} onCancel={() => setReclaim(null)} onConfirm={doReclaim} />
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function PageBtn({ children, onClick, active, disabled, label }: { children: React.ReactNode; onClick: () => void; active?: boolean; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={`flex size-8 items-center justify-center rounded-[8px] text-[13px] font-medium transition disabled:opacity-40 ${active ? "bg-ink text-white" : "bg-white/80 text-ink hover:bg-white"}`}
    >
      {children}
    </button>
  );
}

