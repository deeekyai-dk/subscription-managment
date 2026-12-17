"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/brand";
import { Button, Modal, SearchBox } from "@/components/app/ui";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { freeSeats, isCurrent, liveSub } from "@/lib/people";
import { inr, seatPrice } from "@/lib/data";

/** Give one or more people a seat on one or more apps. */
export function AssignModal({
  open,
  onClose,
  subIds = [],
  employeeIds = [],
  bulk = false,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  subIds?: string[];
  employeeIds?: string[];
  bulk?: boolean;
  onDone?: (msg: string) => void;
}) {
  const { data, membership, reload, log } = useWorkspace();
  const [apps, setApps] = useState<string[]>([]);
  const [people, setPeople] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [appQ, setAppQ] = useState("");
  const [raise, setRaise] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setApps(subIds);
    setPeople(employeeIds);
    setQ("");
    setAppQ("");
    setError(null);
    setRaise(true);
    // Arrays are new each render; key on their contents.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, subIds.join(","), employeeIds.join(",")]);

  const subs = data.subscriptions.filter(liveSub);
  const emps = data.employees.filter(isCurrent);
  const has = useMemo(() => new Set(data.assignments.map((a) => `${a.subscription_id}:${a.employee_id}`)), [data.assignments]);
  const teams = [...new Set(emps.map((e) => e.department).filter((d): d is string => !!d))].sort();

  const shownApps = subs.filter((s) => !appQ || s.name.toLowerCase().includes(appQ.toLowerCase()));
  const shownPeople = emps.filter((e) => !q || `${e.full_name} ${e.email} ${e.department}`.toLowerCase().includes(q.toLowerCase()));

  const plan = apps.map((sid) => {
    const s = subs.find((x) => x.id === sid)!;
    const add = people.filter((eid) => !has.has(`${sid}:${eid}`));
    const free = freeSeats(s, data);
    return { s, add, over: Math.max(0, add.length - free) };
  });
  const total = plan.reduce((t, p) => t + p.add.length, 0);
  const over = plan.filter((p) => p.over > 0);
  const extraCost = over.reduce((t, p) => t + p.over * seatPrice(p.s), 0);

  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  function toggleTeam(t: string) {
    const ids = emps.filter((e) => e.department === t).map((e) => e.id);
    const all = ids.every((id) => people.includes(id));
    setPeople(all ? people.filter((id) => !ids.includes(id)) : [...new Set([...people, ...ids])]);
  }

  async function save() {
    setError(null);
    if (!apps.length) return setError("Pick at least one app.");
    if (!people.length) return setError("Pick at least one person.");
    if (!total) return setError("Everyone you picked already has these apps.");
    setBusy(true);
    const sb = supabase();
    const rows = plan.flatMap((p) => p.add.map((eid) => ({ company_id: membership.company_id, subscription_id: p.s.id, employee_id: eid, last_used_at: null })));
    const { error } = await sb.from("assignments").insert(rows);
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    if (raise) {
      for (const p of over) await sb.from("subscriptions").update({ seats_total: p.s.seats_total + p.over }).eq("id", p.s.id);
    }
    const appNames = plan.filter((p) => p.add.length).map((p) => p.s.name);
    const who = people.length === 1 ? data.employees.find((e) => e.id === people[0])?.full_name : `${people.length} people`;
    await log("add", "Subscription assigned", `${appNames.join(", ")} → ${who}`);
    await reload();
    setBusy(false);
    onDone?.(`${total} ${total === 1 ? "seat" : "seats"} assigned`);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={bulk ? "Bulk assign" : "Assign subscription"}
      subtitle={bulk ? "Give a whole team the same apps in one go." : "Pick the app and who should get a seat."}
      width={760}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] text-ink-2">
            {total ? (
              <>
                Adds <b className="text-ink">{total}</b> {total === 1 ? "seat" : "seats"}
              </>
            ) : (
              "Nothing to add yet"
            )}
          </span>
          <span className="flex gap-2.5">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy || !total}>
              {busy ? "Assigning…" : "Assign"}
            </Button>
          </span>
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2.5">
          <p className="text-[13px] font-semibold text-ink">
            Apps <span className="font-normal text-muted">· {apps.length} picked</span>
          </p>
          <SearchBox value={appQ} onChange={setAppQ} placeholder="Search apps" />
          <div className="flex max-h-[340px] flex-col gap-1 overflow-y-auto pr-1">
            {shownApps.map((s) => {
              const on = apps.includes(s.id);
              const free = freeSeats(s, data);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(apps, setApps, s.id)}
                  className={`flex items-center gap-3 rounded-[12px] border px-3 py-2 text-left transition ${on ? "border-violet bg-violet/8" : "border-transparent bg-white/60 hover:bg-white"}`}
                >
                  <VendorMark vendor={s.vendor} name={s.name} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-ink">{s.name}</span>
                    <span className={`block text-[12px] ${free ? "text-muted" : "text-[#C75C0A]"}`}>{free ? `${free} free of ${s.seats_total}` : "No free seats"}</span>
                  </span>
                  <Tick on={on} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-2.5">
          <p className="text-[13px] font-semibold text-ink">
            People <span className="font-normal text-muted">· {people.length} picked</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {teams.map((t) => {
              const ids = emps.filter((e) => e.department === t).map((e) => e.id);
              const all = ids.length > 0 && ids.every((id) => people.includes(id));
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTeam(t)}
                  className={`rounded-full border px-2.5 py-1 text-[12px] transition ${all ? "border-ink bg-ink text-white" : "border-white bg-white/70 text-ink hover:bg-white"}`}
                >
                  {t} <span className={all ? "text-lime" : "text-muted"}>{ids.length}</span>
                </button>
              );
            })}
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Search people" />
          <div className="flex max-h-[280px] flex-col gap-1 overflow-y-auto pr-1">
            {shownPeople.map((e) => {
              const on = people.includes(e.id);
              const hasAll = apps.length > 0 && apps.every((sid) => has.has(`${sid}:${e.id}`));
              return (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(people, setPeople, e.id)}
                  className={`flex items-center gap-3 rounded-[12px] border px-3 py-1.5 text-left transition ${on ? "border-violet bg-violet/8" : "border-transparent bg-white/60 hover:bg-white"}`}
                >
                  <Avatar name={e.full_name} size={28} ring={false} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] text-ink">{e.full_name}</span>
                    <span className="block truncate text-[12px] text-muted">{hasAll ? "Already has it" : e.department}</span>
                  </span>
                  <Tick on={on} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {error && <p className="mt-4 rounded-[12px] bg-[#FFE8EC] px-3.5 py-2.5 text-[13px] text-[#A3243A]">{error}</p>}
      {over.length > 0 && (
        <div className="mt-4 flex flex-col gap-2 rounded-[14px] bg-[#F5902A]/12 px-4 py-3 text-[13px] text-[#8A4307]">
          <span className="flex items-center gap-2 font-medium">
            <Icon.Alert size={16} />
            {over.map((p) => `${p.s.name} needs ${p.over} more`).join(" · ")}
          </span>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={raise} onChange={(e) => setRaise(e.target.checked)} className="size-4 accent-violet" />
            Raise the seat count to match (about {inr(extraCost)} more a month)
          </label>
        </div>
      )}
    </Modal>
  );
}

function Tick({ on }: { on: boolean }) {
  return (
    <span className={`flex size-5 shrink-0 items-center justify-center rounded-[6px] border ${on ? "border-violet bg-violet text-white" : "border-ink/20 bg-white"}`}>
      {on && <Icon.Check size={13} />}
    </span>
  );
}
