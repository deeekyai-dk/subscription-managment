"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Avatar } from "@/components/brand";
import { Button, Card, CardHeader, EmptyState, Input, Modal, PageHeader, SearchBox, Select, StatusPill, Toast, ViewAll } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { TEMPLATES, runReport, type Template } from "@/lib/reports";
import { findLeaks } from "@/lib/leaks";
import { liveSub } from "@/lib/people";
import { daysUntil, fmtDate, idleAssignments, inrShort, seatsUsed, spendByMonth, type Report } from "@/lib/data";

const CARDS: Template[] = ["spend", "usage", "renewals", "leakage"];
const SCHEDULE_TEXT = { daily: "Every day · 9:00 AM", weekly: "Every Monday · 9:00 AM", monthly: "1st of every month · 9:00 AM" } as const;

export default function ReportsPage() {
  const { data, me, canEdit, reload, log } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [form, setForm] = useState<{ edit: Report | null; scheduled: boolean; template?: Template } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const saved = data.reports.filter((r) => !r.schedule && r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const scheduled = data.reports.filter((r) => r.schedule);

  async function run(r: Report) {
    runReport(r.name, r.template, r.format, data);
    await supabase().from("reports").update({ last_run_at: new Date().toISOString() }).eq("id", r.id);
    await reload();
  }

  // Shared links open the report straight away.
  useEffect(() => {
    const id = params.get("run");
    const r = id && data.reports.find((x) => x.id === id);
    if (r) {
      runReport(r.name, r.template, r.format, data);
      router.replace("/reports");
    }
  }, [params, data, router]);

  async function toggle(r: Report) {
    const { error } = await supabase().from("reports").update({ enabled: !r.enabled }).eq("id", r.id);
    if (error) return setToast(error.message);
    await log("info", r.enabled ? "Schedule paused" : "Schedule turned on", r.name);
    await reload();
  }

  async function share(r: Report) {
    const link = `${location.origin}/reports?run=${r.id}`;
    try {
      await navigator.clipboard.writeText(link);
      setToast("Link copied. Anyone in your workspace can open it.");
    } catch {
      setToast(`Copy blocked by the browser. Link: ${link}`);
    }
  }

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Build, schedule and share spend reports with your team."
        actions={
          canEdit && (
            <>
              <Button variant="secondary" icon={<Icon.Renew size={18} />} onClick={() => setForm({ edit: null, scheduled: true })}>
                Schedule
              </Button>
              <Button icon={<Icon.Report size={18} />} onClick={() => setForm({ edit: null, scheduled: false })}>
                New report
              </Button>
            </>
          )
        }
      />

      <SampleDataBanner />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CARDS.map((t) => (
          <Card key={t}>
            <div className="h-[150px] rounded-[14px] border border-white bg-white/75 p-3.5">
              <Preview t={t} />
            </div>
            <div>
              <p className="text-[17px] font-bold text-ink">{TEMPLATES[t].name}</p>
              <p className="text-[13px] text-muted">{TEMPLATES[t].text}</p>
            </div>
            <div className="flex items-center justify-between">
              <ViewAll onClick={() => runReport(TEMPLATES[t].name, t, "csv", data)}>Generate</ViewAll>
              <span className="flex gap-1.5">
                {(["pdf", "csv"] as const).map((f) => (
                  <button key={f} type="button" onClick={() => runReport(TEMPLATES[t].name, t, f, data)} className="rounded-[6px] bg-ink/6 px-2 py-0.5 text-[11px] font-semibold uppercase text-ink-2 hover:bg-ink/12">
                    {f}
                  </button>
                ))}
              </span>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[760fr_380fr]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardHeader icon={<Icon.Report size={20} />} title="Saved reports" subtitle="Reports your team runs most" />
            <div className="w-full sm:w-[220px]">
              <SearchBox value={q} onChange={setQ} placeholder="Search reports" />
            </div>
          </div>
          {saved.length === 0 ? (
            <EmptyState icon={<Icon.Report size={22} />} title={q ? "No reports match" : "No saved reports yet"} text={q ? "Try another name." : "Save a report to run it again in one click."} action={canEdit && !q ? <Button onClick={() => setForm({ edit: null, scheduled: false })}>New report</Button> : undefined} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-ink/8 text-left text-[11px] uppercase tracking-[0.06em] text-muted">
                    <th className="py-2 font-medium">Report</th>
                    <th className="py-2 font-medium">Owner</th>
                    <th className="py-2 font-medium">Last run</th>
                    <th className="py-2 font-medium">Format</th>
                    <th className="py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/8">
                  {saved.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3">
                        <button type="button" disabled={!canEdit} onClick={() => setForm({ edit: r, scheduled: false })} className="flex items-center gap-3 text-left">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-violet/12 text-violet">
                            <Icon.Report size={16} />
                          </span>
                          <span>
                            <span className="block text-[15px] font-semibold text-ink">{r.name}</span>
                            <span className="block text-[12px] text-muted">{TEMPLATES[r.template].name}</span>
                          </span>
                        </button>
                      </td>
                      <td className="py-2.5 pr-3">
                        {r.owner_name ? (
                          <span className="flex items-center gap-2 text-[14px] text-ink">
                            <Avatar name={r.owner_name} size={26} ring={false} />
                            {r.owner_name}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-[14px] text-ink-2">{r.last_run_at ? fmtDate(r.last_run_at.slice(0, 10), { month: "short", day: "numeric" }) : "Never"}</td>
                      <td className="py-2.5 pr-3">
                        <StatusPill tone="gray">{r.format.toUpperCase()}</StatusPill>
                      </td>
                      <td className="py-2.5 text-right">
                        <span className="flex justify-end gap-2">
                          <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" onClick={() => run(r)}>
                            Run
                          </Button>
                          <Button variant="secondary" className="!h-8 !px-3 !text-[13px]" onClick={() => share(r)}>
                            Share
                          </Button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            icon={<Icon.Renew size={20} />}
            color="teal"
            title="Scheduled"
            subtitle="Run on a schedule for your team"
            action={canEdit ? <ViewAll onClick={() => setForm({ edit: null, scheduled: true })}>Add</ViewAll> : undefined}
          />
          {scheduled.length === 0 ? (
            <p className="text-[13px] text-muted">No schedules yet.</p>
          ) : (
            scheduled.map((r) => (
              <div key={r.id} className="flex flex-col gap-2 rounded-[14px] border border-white bg-white/70 p-3.5">
                <span className="flex items-center justify-between gap-2">
                  <button type="button" disabled={!canEdit} onClick={() => setForm({ edit: r, scheduled: true })} className="truncate text-left text-[15px] font-semibold text-ink hover:underline">
                    {r.name}
                  </button>
                  <Switch on={r.enabled} disabled={!canEdit} onChange={() => toggle(r)} label={`Schedule ${r.name}`} />
                </span>
                <span className="flex items-center gap-2 text-[12px] text-ink-2">
                  <Icon.Renew size={14} className="text-muted" />
                  {SCHEDULE_TEXT[r.schedule!]}
                </span>
                {r.recipients && (
                  <span className="flex items-center gap-2 text-[12px] text-ink-2">
                    <Icon.Users size={14} className="text-muted" />
                    To {r.recipients}
                  </span>
                )}
              </div>
            ))
          )}
          <p className="mt-auto text-[12px] text-muted">Scheduled reports are ready to run from here on their day. Emailing them needs email sending set up for your workspace.</p>
        </Card>
      </div>

      {form && <ReportForm edit={form.edit} scheduled={form.scheduled} ownerName={me.name} onClose={() => setForm(null)} onToast={setToast} />}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function Preview({ t }: { t: Template }) {
  const { data } = useWorkspace();
  const live = data.subscriptions.filter(liveSub);
  if (t === "spend") {
    const m = spendByMonth(data, 6);
    const max = Math.max(1, ...m.map((x) => x.value));
    return (
      <div className="flex h-full flex-col">
        <span className="text-[15px] font-bold text-ink">{inrShort(m[5]?.value ?? 0)}</span>
        <span className="text-[11px] text-muted">{m[5]?.label} spend</span>
        <span className="mt-auto flex h-[70px] items-end gap-2">
          {m.map((x, i) => (
            <span key={x.key} className="flex flex-1 flex-col items-center gap-1">
              <span className="w-full rounded-t-[5px]" style={{ height: `${Math.max(6, (x.value / max) * 56)}px`, background: i === 5 ? "#7156D9" : "var(--forecast-bar, #D3C9F6)" }} />
              <span className={`text-[9px] ${i === 5 ? "font-semibold text-violet" : "text-muted"}`}>{x.label}</span>
            </span>
          ))}
        </span>
      </div>
    );
  }
  if (t === "usage") {
    const seats = live.reduce((a, s) => a + s.seats_total, 0);
    const idle = live.reduce((a, s) => a + idleAssignments(s.id, data.assignments).length + Math.max(0, s.seats_total - seatsUsed(s.id, data.assignments)), 0);
    const pct = seats ? Math.round(((seats - idle) / seats) * 100) : 0;
    const r = 34;
    const c = 2 * Math.PI * r;
    return (
      <div className="flex h-full items-center gap-4">
        <span className="relative flex size-[88px] shrink-0 items-center justify-center">
          <svg width={88} height={88} className="absolute -rotate-90" aria-hidden="true">
            <circle cx={44} cy={44} r={r} fill="none" stroke="#F5902A" strokeWidth={11} />
            <circle cx={44} cy={44} r={r} fill="none" stroke="#7156D9" strokeWidth={11} strokeDasharray={`${(pct / 100) * c} ${c}`} />
          </svg>
          <span className="text-center leading-tight">
            <span className="block text-[17px] font-bold text-ink">{pct}%</span>
            <span className="text-[9px] text-muted">in use</span>
          </span>
        </span>
        <span className="flex flex-col gap-2 text-[11px] text-muted">
          <span>
            <span className="mr-1 inline-block size-2 rounded-full bg-violet" />
            Used <b className="block text-[13px] text-ink">{(seats - idle).toLocaleString("en-IN")} seats</b>
          </span>
          <span>
            <span className="mr-1 inline-block size-2 rounded-full bg-[#F5902A]" />
            Idle <b className="block text-[13px] text-ink">{idle.toLocaleString("en-IN")} seats</b>
          </span>
        </span>
      </div>
    );
  }
  if (t === "renewals") {
    const items = live.map((s) => ({ s, d: daysUntil(s.renewal_date) ?? -1 })).filter((x) => x.d >= 0 && x.d <= 90).sort((a, b) => a.d - b.d);
    let acc = 0;
    const total = items.reduce((a, x) => a + x.s.cost, 0) || 1;
    const pts = [{ x: 0, y: 0 }, ...items.map((x) => ({ x: x.d / 90, y: (acc += x.s.cost) / total }))];
    const path = pts.map((p, i) => `${i ? "H" + (p.x * 200).toFixed(1) + " V" : "M0 "}${(60 - p.y * 54).toFixed(1)}`).join(" ");
    return (
      <div className="flex h-full flex-col">
        <span className="text-[15px] font-bold text-ink">{inrShort(items.reduce((a, x) => a + x.s.cost, 0))}</span>
        <span className="text-[11px] text-muted">renewing in 90 days</span>
        <svg viewBox="0 0 200 64" className="mt-auto w-full" aria-hidden="true">
          <path d={path} fill="none" stroke="#7156D9" strokeWidth={2} />
          {pts.slice(1).map((p, i) => (
            <circle key={i} cx={p.x * 200} cy={60 - p.y * 54} r={2.6} fill="#fff" stroke="#7156D9" strokeWidth={1.5} />
          ))}
        </svg>
      </div>
    );
  }
  const { leaks } = findLeaks(data);
  const sum = (types: string[]) => leaks.filter((l) => types.includes(l.type)).reduce((a, l) => a + l.yearly / 12, 0);
  const rows: [string, number, string][] = [
    ["Overlaps", sum(["duplicate"]), "#FF4F79"],
    ["Idle seats", sum(["unused", "ex-employee"]), "#F5902A"],
    ["Never handed out", sum(["oversized"]), "#00DCC5"],
  ];
  const total = rows.reduce((a, r) => a + r[1], 0);
  return (
    <div className="flex h-full flex-col">
      <span className="text-[15px] font-bold text-ink">{inrShort(total)}</span>
      <span className="text-[11px] text-muted">could be saved / month</span>
      <span className="my-2 flex h-1.5 gap-1">
        {rows.map(([l, v, c]) => (
          <span key={l} className="rounded-full" style={{ flex: v || 0.001, background: c }} />
        ))}
      </span>
      <span className="flex flex-col gap-1">
        {rows.map(([l, v, c]) => (
          <span key={l} className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-ink-2">
              <span className="size-1.5 rounded-full" style={{ background: c }} />
              {l}
            </span>
            <b className="text-ink">{inrShort(v)}</b>
          </span>
        ))}
      </span>
    </div>
  );
}

function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: () => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange} className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? "bg-violet" : "bg-ink/15"} disabled:opacity-60`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

function ReportForm({ edit, scheduled, ownerName, onClose, onToast }: { edit: Report | null; scheduled: boolean; ownerName: string; onClose: () => void; onToast: (m: string) => void }) {
  const { data, membership, reload, log } = useWorkspace();
  const [name, setName] = useState(edit?.name ?? "");
  const [template, setTemplate] = useState<Template>(edit?.template ?? "spend");
  const [format, setFormat] = useState<"csv" | "pdf">(edit?.format ?? "csv");
  const [schedule, setSchedule] = useState<string>(edit?.schedule ?? (scheduled ? "weekly" : ""));
  const [recipients, setRecipients] = useState(edit?.recipients ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suggested = useMemo(() => TEMPLATES[template].name, [template]);

  async function save(runNow: boolean) {
    setError(null);
    const finalName = name.trim() || suggested;
    setBusy(true);
    const row = {
      company_id: membership.company_id,
      name: finalName,
      template,
      format,
      schedule: schedule || null,
      recipients: recipients.trim() || null,
      enabled: edit ? edit.enabled : !!schedule,
      owner_name: edit?.owner_name ?? ownerName,
      ...(runNow ? { last_run_at: new Date().toISOString() } : {}),
    };
    const sb = supabase();
    const { error } = edit ? await sb.from("reports").update(row).eq("id", edit.id) : await sb.from("reports").insert(row);
    setBusy(false);
    if (error) return setError(error.message.includes("reports") ? "Saved reports aren’t set up in the database yet. You can still generate any report from the cards above." : error.message);
    if (runNow) runReport(finalName, template, format, data);
    await log("add", edit ? "Report updated" : "Report saved", finalName);
    await reload();
    onToast(edit ? "Report updated" : schedule ? "Schedule added" : "Report saved");
    onClose();
  }

  async function del() {
    if (!edit) return;
    setBusy(true);
    const { error } = await supabase().from("reports").delete().eq("id", edit.id);
    setBusy(false);
    if (error) return setError(error.message);
    await reload();
    onToast("Report deleted");
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={edit ? `Edit ${edit.name}` : scheduled ? "Schedule a report" : "New report"}
      subtitle="Pick what it shows and how you want it."
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {edit ? (
            <button type="button" onClick={del} disabled={busy} className="flex items-center gap-1.5 text-[14px] font-medium text-[#DB334D] hover:underline">
              <Icon.Trash size={16} /> Delete
            </button>
          ) : (
            <span />
          )}
          <span className="flex gap-2.5">
            <Button variant="secondary" onClick={() => save(false)} disabled={busy}>
              Save
            </Button>
            {!schedule && (
              <Button onClick={() => save(true)} disabled={busy}>
                Save and run
              </Button>
            )}
          </span>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {error && <p className="rounded-[12px] bg-[#FFE8EC] px-3.5 py-2.5 text-[13px] text-[#A3243A] sm:col-span-2">{error}</p>}
        <Input label="Name" placeholder={suggested} value={name} onChange={(e) => setName(e.target.value)} className="sm:col-span-2" autoFocus />
        <Select label="Shows" value={template} onChange={(e) => setTemplate(e.target.value as Template)} options={(Object.keys(TEMPLATES) as Template[]).map((k) => ({ value: k, label: `${TEMPLATES[k].name} · ${TEMPLATES[k].text}` }))} className="sm:col-span-2" />
        <Select
          label="Format"
          value={format}
          onChange={(e) => setFormat(e.target.value as "csv" | "pdf")}
          options={[
            { value: "csv", label: "CSV (spreadsheet)" },
            { value: "pdf", label: "PDF (print view)" },
          ]}
        />
        <Select
          label="Schedule"
          value={schedule}
          onChange={(e) => setSchedule(e.target.value)}
          options={[
            { value: "", label: "Only when I run it" },
            { value: "daily", label: "Daily" },
            { value: "weekly", label: "Weekly" },
            { value: "monthly", label: "Monthly" },
          ]}
        />
        {schedule && <Input label="For" placeholder="e.g. Finance team" value={recipients} onChange={(e) => setRecipients(e.target.value)} className="sm:col-span-2" />}
      </div>
    </Modal>
  );
}
