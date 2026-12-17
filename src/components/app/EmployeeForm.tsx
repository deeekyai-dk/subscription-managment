"use client";

import { useEffect, useState } from "react";
import { Button, Input, Modal, Select } from "@/components/app/ui";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { isEmail } from "@/lib/flow";
import { TEAMS } from "@/lib/people";
import { toISODate, today, type Employee } from "@/lib/data";

type Form = { full_name: string; email: string; department: string; title: string; status: Employee["status"]; start_date: string; end_date: string };

export function EmployeeForm({ open, onClose, edit, onSaved }: { open: boolean; onClose: () => void; edit?: Employee | null; onSaved?: (msg: string, id?: string) => void }) {
  const { membership, data, reload, log } = useWorkspace();
  const [f, setF] = useState<Form>({ full_name: "", email: "", department: TEAMS[0], title: "", status: "active", start_date: "", end_date: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setF(
      edit
        ? {
            full_name: edit.full_name,
            email: edit.email ?? "",
            department: edit.department ?? TEAMS[0],
            title: edit.title ?? "",
            status: edit.status,
            start_date: edit.start_date ?? "",
            end_date: edit.end_date ?? "",
          }
        : { full_name: "", email: "", department: TEAMS[0], title: "", status: "active", start_date: toISODate(today()), end_date: "" },
    );
  }, [open, edit]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const teams = [...new Set([...TEAMS, ...data.employees.map((e) => e.department).filter((d): d is string => !!d)])];

  async function save() {
    setError(null);
    if (f.full_name.trim().length < 2) return setError("Enter their full name.");
    if (f.email && !isEmail(f.email.trim())) return setError("That email doesn’t look right.");
    const email = f.email.trim().toLowerCase();
    if (email && data.employees.some((e) => e.email?.toLowerCase() === email && e.id !== edit?.id)) return setError("Someone with this email is already on the list.");
    if (f.status === "leaving" && !f.end_date) return setError("Pick their last day.");
    if (f.status === "joining" && !f.start_date) return setError("Pick their first day.");
    setBusy(true);
    const row = {
      company_id: membership.company_id,
      full_name: f.full_name.trim(),
      email: email || null,
      department: f.department,
      title: f.title.trim() || null,
      status: f.status,
      start_date: f.start_date || null,
      end_date: f.status === "leaving" || f.status === "left" ? f.end_date || null : null,
    };
    const sb = supabase();
    const res = edit ? await sb.from("employees").update(row).eq("id", edit.id).select("id").single() : await sb.from("employees").insert(row).select("id").single();
    if (res.error) {
      setBusy(false);
      return setError(res.error.message);
    }
    await log(edit ? "info" : "add", edit ? "Employee updated" : "New employee added", `${row.full_name} · ${row.department}`);
    await reload();
    setBusy(false);
    onSaved?.(edit ? `${row.full_name} updated` : `${row.full_name} added`, res.data?.id);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? `Edit ${edit.full_name}` : "Add employee"}
      subtitle="Who they are and which team pays for their tools."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? "Saving…" : edit ? "Save changes" : "Add employee"}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {error && <p className="rounded-[12px] bg-[#FFE8EC] px-3.5 py-2.5 text-[13px] text-[#A3243A] sm:col-span-2">{error}</p>}
        <Input label="Full name" placeholder="e.g. Riya Menon" value={f.full_name} onChange={(e) => set("full_name", e.target.value)} autoFocus />
        <Input label="Work email" type="email" placeholder="riya@company.com" value={f.email} onChange={(e) => set("email", e.target.value)} />
        <Select label="Team" value={f.department} onChange={(e) => set("department", e.target.value)} options={teams} />
        <Input label="Job title" placeholder="e.g. Product designer" value={f.title} onChange={(e) => set("title", e.target.value)} />
        <Select
          label="Status"
          value={f.status}
          onChange={(e) => set("status", e.target.value as Form["status"])}
          options={[
            { value: "active", label: "Active" },
            { value: "joining", label: "Joining soon" },
            { value: "leaving", label: "Leaving" },
            ...(edit?.status === "left" ? [{ value: "left", label: "Left" }] : []),
          ]}
        />
        <Input label={f.status === "joining" ? "First day" : "Start date"} type="date" value={f.start_date} onChange={(e) => set("start_date", e.target.value)} />
        {(f.status === "leaving" || f.status === "left") && (
          <Input label="Last day" type="date" value={f.end_date} onChange={(e) => set("end_date", e.target.value)} hint="Their seats show up as ready to reclaim." className="sm:col-span-2" />
        )}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
