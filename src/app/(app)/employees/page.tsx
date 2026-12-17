"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/brand";
import { Button, Card, CardHeader, EmptyState, KpiCard, PageHeader, SearchBox, StatusPill, Toast, ViewAll } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { CsvImport } from "@/components/app/CsvImport";
import { EmployeeForm } from "@/components/app/EmployeeForm";
import { EmployeeDetail, employeeStatus } from "@/components/app/EmployeeDetail";
import { AssignModal } from "@/components/app/AssignModal";
import { FilterChips, Pager } from "@/components/app/Pager";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { isCurrent, moveDays, seatsOf, subForRequest } from "@/lib/people";
import { downloadFile, fmtDate, inr, lastMonths, parseDate, pctChange, seatPrice, timeAgo, toCSV, today, type Employee } from "@/lib/data";

const PAGE = 7;

export default function EmployeesPage() {
  const { data, canEdit, isAdmin, membership, reload, log } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const [team, setTeam] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [assignFor, setAssignFor] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const o = params.get("open");
    if (o) setOpenId(o);
    if (params.get("new") === "1") setFormOpen(true);
  }, [params]);

  const people = data.employees.filter(isCurrent);
  const cost = useMemo(() => new Map(people.map((e) => [e.id, seatsOf(e.id, data)])), [people, data]);
  const t = today();
  const monthStart = new Date(t.getFullYear(), t.getMonth(), 1);
  const monthEnd = new Date(t.getFullYear(), t.getMonth() + 1, 0);
  const inMonth = (s: string | null) => {
    const d = parseDate(s);
    return !!d && d >= monthStart && d <= monthEnd;
  };

  const m = useMemo(() => {
    const headcountAt = (d: Date) =>
      data.employees.filter((e) => {
        const s = parseDate(e.start_date);
        const end = parseDate(e.end_date);
        return (!s || s <= d) && (!end || end > d || e.status === "leaving");
      }).length;
    const months = lastMonths(6).map((x) => new Date(x.date.getFullYear(), x.date.getMonth() + 1, 0));
    const before = headcountAt(new Date(t.getFullYear(), t.getMonth(), 0));
    const joining = people.filter((e) => e.status === "joining" || (inMonth(e.start_date) && e.status === "active"));
    const leaving = people.filter((e) => e.status === "leaving");
    const leavingSeats = leaving.reduce((n, e) => n + (cost.get(e.id)?.length ?? 0), 0);
    const total = people.reduce((n, e) => n + (cost.get(e.id) ?? []).reduce((a, x) => a + x.monthly, 0), 0);
    return {
      before,
      spark: months.map(headcountAt),
      joining,
      needSetup: joining.filter((e) => !(cost.get(e.id)?.length)).length,
      leaving,
      leavingSeats,
      avg: people.length ? total / people.length : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cost]);

  const teams = useMemo(() => {
    const c = new Map<string, number>();
    for (const e of people) if (e.department) c.set(e.department, (c.get(e.department) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [people]);

  const unusedTotal = [...cost.values()].reduce((n, s) => n + s.filter((x) => x.idle).length, 0);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return people
      .filter((e) => team === "all" || e.department === team)
      .filter((e) => !s || `${e.full_name} ${e.email} ${e.department} ${e.title}`.toLowerCase().includes(s))
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [people, team, q]);
  useEffect(() => setPage(1), [team, q]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);

  // Access requests (pending) and people asking to join the workspace.
  const pending = data.requests.filter((r) => r.status === "pending");
  const joinReqs = isAdmin ? data.members.filter((x) => x.status === "pending") : [];
  const moving = people
    .filter((e) => e.status === "joining" || e.status === "leaving")
    .sort((a, b) => (moveDays(a) ?? 999) - (moveDays(b) ?? 999));

  async function decide(id: string, status: "approved" | "rejected", label: string) {
    setBusy(id);
    const { error } = await supabase().from("access_requests").update({ status, decided_at: new Date().toISOString() }).eq("id", id);
    if (error) {
      setBusy(null);
      return setToast(error.message);
    }
    await log(status === "approved" ? "done" : "remove", status === "approved" ? "Access approved" : "Access declined", label);
    await reload();
    setBusy(null);
    setToast(status === "approved" ? "Approved. Set up the seat from Assignments." : "Request declined");
  }

  async function decideMember(userId: string, approve: boolean, name: string) {
    setBusy(userId);
    const { error } = await supabase().rpc("approve_member", { p_company: membership.company_id, p_user: userId, p_approve: approve });
    if (error) {
      setBusy(null);
      return setToast(error.message);
    }
    await reload();
    setBusy(null);
    setToast(approve ? `${name} can now sign in to ${data.company.name}` : `${name}’s request declined`);
  }

  function exportCsv() {
    downloadFile(
      `subnex-employees-${new Date().toISOString().slice(0, 10)}.csv`,
      toCSV(
        rows.map((e) => {
          const s = cost.get(e.id) ?? [];
          return {
            full_name: e.full_name,
            email: e.email,
            department: e.department,
            title: e.title,
            status: e.status,
            start_date: e.start_date,
            end_date: e.end_date,
            apps: s.map((x) => x.sub.name).join("; "),
            monthly_cost: Math.round(s.reduce((a, x) => a + x.monthly, 0)),
          };
        }),
      ),
    );
  }

  const open = data.employees.find((e) => e.id === openId) ?? null;

  return (
    <>
      <PageHeader
        title="Employees"
        subtitle={
          people.length
            ? `${people.length} people across ${teams.length || 1} ${teams.length === 1 ? "team" : "teams"}.${unusedTotal ? ` ${unusedTotal} unused ${unusedTotal === 1 ? "seat" : "seats"} can be reclaimed today.` : ""}`
            : "Everyone in the company and the tools they use."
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
                icon={<Icon.UserPlus size={18} />}
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                Add employee
              </Button>
            )}
          </>
        }
      />

      <SampleDataBanner />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard hero label="Total employees" value={people.length} delta={pctChange(people.length, m.before)} icon={<Icon.Users size={20} />} spark={m.spark} />
        <KpiCard
          label="Joining this month"
          value={m.joining.length}
          foot={m.needSetup ? `${m.needSetup} need app setup` : "all set up"}
          icon={<Icon.UserPlus size={20} className="text-[#0DA699]" />}
          iconBg="rgba(0,168,153,0.14)"
          spark={[1, 2, 1.5, 3, 2.4, 3.6]}
          sparkColor="#0DA699"
        />
        <KpiCard
          label="Leaving"
          value={m.leaving.length}
          foot={m.leavingSeats ? `${m.leavingSeats} licenses to reclaim` : "no seats to reclaim"}
          icon={<Icon.Renew size={20} className="text-[#DB334D]" />}
          iconBg="rgba(219,51,77,0.14)"
          spark={[2, 1, 2.4, 1.2, 2.8, 1.6]}
          sparkColor="#DB334D"
        />
        <KpiCard
          label="Avg. cost per person"
          value={inr(m.avg)}
          foot="per month"
          icon={<Icon.Card size={20} className="text-[#F5902A]" />}
          iconBg="rgba(245,144,42,0.16)"
          spark={[2, 2.2, 2.1, 2.6, 2.5, 3]}
          sparkColor="#DB334D"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[760fr_380fr]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardHeader icon={<Icon.Users size={20} />} title="People" subtitle="Who uses what, and what it costs" />
            <div className="w-full sm:w-[220px]">
              <SearchBox value={q} onChange={setQ} placeholder="Search people" />
            </div>
          </div>
          <FilterChips
            value={team}
            onChange={setTeam}
            items={[{ id: "all", label: "All", count: people.length }, ...teams.slice(0, 4).map(([n, c]) => ({ id: n, label: n, count: c }))]}
          />
          {teams.length > 4 && (
            <div className="-mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
              {teams.slice(4).map(([n, c]) => (
                <button key={n} type="button" onClick={() => setTeam(n)} className={`hover:text-ink ${team === n ? "font-semibold text-ink" : ""}`}>
                  {n} {c}
                </button>
              ))}
            </div>
          )}
          {shown.length === 0 ? (
            <EmptyState
              icon={<Icon.Users size={22} />}
              title={q || team !== "all" ? "No one matches" : "No employees yet"}
              text={q || team !== "all" ? "Try a different search or team." : "Add people one by one or import a CSV from your HR tool."}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px]">
                <thead>
                  <tr className="border-b border-ink/8 text-left text-[11px] uppercase tracking-[0.06em] text-muted">
                    <th className="py-2 font-medium">Employee</th>
                    <th className="py-2 font-medium">Team</th>
                    <th className="py-2 font-medium">Apps</th>
                    <th className="py-2 font-medium">Monthly cost</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {shown.map((e) => {
                    const s = cost.get(e.id) ?? [];
                    const st = employeeStatus(e, s.filter((x) => x.idle).length);
                    return (
                      <tr key={e.id} className="cursor-pointer hover:bg-white/40" onClick={() => setOpenId(e.id)}>
                        <td className="py-2 pr-3">
                          <span className="flex items-center gap-3">
                            <Avatar name={e.full_name} size={34} ring={false} />
                            <span className="min-w-0">
                              <span className="block truncate text-[15px] font-semibold text-ink">{e.full_name}</span>
                              <span className="block truncate text-[13px] text-muted">{e.email ?? e.title}</span>
                            </span>
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-[14px] text-ink-2">{e.department ?? "—"}</td>
                        <td className="py-2 pr-3">
                          <span className="flex items-center gap-1">
                            {s.slice(0, 4).map((x) => (
                              <VendorMark key={x.a.id} vendor={x.sub.vendor} name={x.sub.name} size={24} />
                            ))}
                            {s.length > 4 && <span className="ml-1 text-[12px] text-muted">+{s.length - 4}</span>}
                            {s.length === 0 && <span className="text-[13px] text-muted">None</span>}
                          </span>
                        </td>
                        <td className="py-2 text-[15px] font-semibold text-ink">{inr(s.reduce((a, x) => a + x.monthly, 0))}</td>
                        <td className="py-2">
                          <StatusPill tone={st.tone}>{st.label}</StatusPill>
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
                Showing {shown.length} of {rows.length} {rows.length === 1 ? "person" : "people"}
              </span>
              <Pager page={page} pages={pages} onPage={setPage} />
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader
              icon={<Icon.List size={20} />}
              color="orange"
              title="Access requests"
              subtitle={pending.length + joinReqs.length ? `${pending.length + joinReqs.length} waiting for you` : "Nothing waiting"}
              action={pending.length + joinReqs.length ? <StatusPill tone="orange">{pending.length + joinReqs.length} new</StatusPill> : undefined}
            />
            {pending.length + joinReqs.length === 0 && <p className="py-2 text-[13px] text-muted">When someone asks for an app or to join the workspace, it shows up here.</p>}
            {joinReqs.slice(0, 2).map((x) => {
              const name = x.full_name || x.email || "Someone";
              return (
                <RequestCard
                  key={x.user_id}
                  name={name}
                  line={`wants to join ${data.company.name}${x.requested_role ? ` as ${x.requested_role}` : ""}`}
                  when={x.created_at}
                  busy={busy === x.user_id}
                  canAct={isAdmin}
                  onApprove={() => decideMember(x.user_id, true, name)}
                  onDecline={() => decideMember(x.user_id, false, name)}
                />
              );
            })}
            {pending.slice(0, Math.max(0, 3 - Math.min(2, joinReqs.length))).map((r) => {
              const e = data.employees.find((x) => x.id === r.employee_id);
              const sub = subForRequest(r.tool_name, r.subscription_id, data.subscriptions);
              const name = e?.full_name ?? "Someone";
              const tool = sub?.name ?? r.tool_name ?? "an app";
              return (
                <RequestCard
                  key={r.id}
                  name={name}
                  line={`wants ${tool}${sub ? ` · ${inr(seatPrice(sub))} / mo` : ""}`}
                  reason={r.reason}
                  when={r.created_at}
                  busy={busy === r.id}
                  canAct={canEdit}
                  onApprove={() => decide(r.id, "approved", `${name} · ${tool}`)}
                  onDecline={() => decide(r.id, "rejected", `${name} · ${tool}`)}
                />
              );
            })}
            {pending.length > 3 && <ViewAll href="/assignments">See all {pending.length}</ViewAll>}
          </Card>

          <Card>
            <CardHeader icon={<Icon.Renew size={20} />} color="teal" title="Joining & leaving" subtitle="Who needs apps set up or taken back" />
            {moving.length === 0 ? (
              <p className="py-2 text-[13px] text-muted">No one is joining or leaving soon.</p>
            ) : (
              moving.slice(0, 4).map((e) => {
                const s = cost.get(e.id) ?? [];
                const joining = e.status === "joining";
                const date = joining ? e.start_date : e.end_date;
                return (
                  <button key={e.id} type="button" onClick={() => setOpenId(e.id)} className="flex items-center gap-3 rounded-[12px] text-left hover:bg-white/40">
                    <Avatar name={e.full_name} size={34} ring={false} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink">{e.full_name}</span>
                      <span className="block truncate text-[12px] text-muted">
                        {date ? fmtDate(date, { month: "short", day: "numeric" }) : "Date not set"} ·{" "}
                        {joining ? (s.length ? `${s.length} apps ready` : "no apps yet") : `save ${inr(s.reduce((a, x) => a + x.monthly, 0))}/mo`}
                      </span>
                    </span>
                    <StatusPill tone={joining ? "violet" : "red"}>{joining ? "Joining" : "Leaving"}</StatusPill>
                  </button>
                );
              })
            )}
          </Card>
        </div>
      </div>

      <EmployeeForm
        open={formOpen}
        edit={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(msg, id) => {
          setToast(msg);
          if (!editing && id) setOpenId(id);
        }}
      />
      <CsvImport kind="employees" open={importOpen} onClose={() => setImportOpen(false)} onDone={setToast} />
      {open && (
        <EmployeeDetail
          emp={open}
          onClose={() => {
            setOpenId(null);
            if (params.get("open") || params.get("new")) router.replace("/employees");
          }}
          onEdit={(e) => {
            setOpenId(null);
            setEditing(e);
            setFormOpen(true);
          }}
          onAssign={(e) => setAssignFor(e.id)}
          onToast={setToast}
        />
      )}
      <AssignModal open={!!assignFor} employeeIds={assignFor ? [assignFor] : []} onClose={() => setAssignFor(null)} onDone={setToast} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function RequestCard({
  name,
  line,
  reason,
  when,
  busy,
  canAct,
  onApprove,
  onDecline,
}: {
  name: string;
  line: string;
  reason?: string | null;
  when: string;
  busy: boolean;
  canAct: boolean;
  onApprove: () => void;
  onDecline: () => void;
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-[14px] border border-white bg-white/70 p-3.5">
      <div className="flex items-start gap-3">
        <Avatar name={name} size={34} ring={false} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[15px] font-semibold text-ink">{name}</span>
            <span className="shrink-0 text-[11px] text-muted">{timeAgo(when)}</span>
          </span>
          <span className="block truncate text-[12px] text-ink-2">{line}</span>
          {reason && <span className="mt-0.5 line-clamp-2 block text-[12px] text-muted">“{reason}”</span>}
        </span>
      </div>
      {canAct && (
        <div className="flex gap-2">
          <Button className="!h-8 !px-3.5 !text-[13px]" disabled={busy} onClick={onApprove}>
            Approve
          </Button>
          <Button variant="secondary" className="!h-8 !px-3.5 !text-[13px]" disabled={busy} onClick={onDecline}>
            Decline
          </Button>
        </div>
      )}
    </div>
  );
}
