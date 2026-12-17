"use client";

import { useEffect, useState } from "react";
import { Button, Input, Modal, Select } from "@/components/app/ui";
import { useWorkspace } from "@/components/app/Workspace";
import { vendorKey } from "@/components/app/VendorMark";
import { supabase } from "@/lib/supabase/client";
import { inr, type Subscription } from "@/lib/data";

export const CATEGORIES = [
  "Productivity & office",
  "Design & creative",
  "Communication",
  "Developer & cloud",
  "Marketing & analytics",
  "HR & finance",
  "Security & IT",
  "Other",
];
export const DEPARTMENTS = ["Engineering", "Design", "Marketing", "Sales", "Finance", "HR", "Operations", "Support", "Company-wide"];

type Form = {
  name: string;
  plan: string;
  category: string;
  billing_cycle: "monthly" | "yearly";
  cost: string;
  seats_total: string;
  renewal_date: string;
  department: string;
  owner_name: string;
  payment_method: string;
  auto_renew: boolean;
  notes: string;
};

const EMPTY: Form = {
  name: "",
  plan: "",
  category: CATEGORIES[0],
  billing_cycle: "monthly",
  cost: "",
  seats_total: "1",
  renewal_date: "",
  department: "Company-wide",
  owner_name: "",
  payment_method: "",
  auto_renew: true,
  notes: "",
};

export function SubscriptionForm({ open, onClose, edit, onSaved }: { open: boolean; onClose: () => void; edit?: Subscription | null; onSaved?: (msg: string) => void }) {
  const { membership, reload, log } = useWorkspace();
  const [f, setF] = useState<Form>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setF(
      edit
        ? {
            name: edit.name,
            plan: edit.plan ?? "",
            category: edit.category ?? "Other",
            billing_cycle: edit.billing_cycle,
            cost: String(edit.cost),
            seats_total: String(edit.seats_total),
            renewal_date: edit.renewal_date ?? "",
            department: edit.department ?? "Company-wide",
            owner_name: edit.owner_name ?? "",
            payment_method: edit.payment_method ?? "",
            auto_renew: edit.auto_renew,
            notes: edit.notes ?? "",
          }
        : EMPTY,
    );
  }, [open, edit]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const cost = Number(f.cost.replace(/[^\d.]/g, ""));
  const seats = Math.max(1, Math.round(Number(f.seats_total) || 1));

  async function save() {
    setError(null);
    if (f.name.trim().length < 2) return setError("Enter the app name.");
    if (!cost || cost < 0) return setError("Enter what you pay per billing period.");
    setBusy(true);
    const row = {
      company_id: membership.company_id,
      name: f.name.trim(),
      vendor: vendorKey(null, f.name) ?? f.name.trim().split(" ")[0].toLowerCase(),
      plan: f.plan.trim() || null,
      category: f.category,
      billing_cycle: f.billing_cycle,
      cost,
      seats_total: seats,
      renewal_date: f.renewal_date || null,
      department: f.department,
      owner_name: f.owner_name.trim() || null,
      payment_method: f.payment_method.trim() || null,
      auto_renew: f.auto_renew,
      notes: f.notes.trim() || null,
    };
    const sb = supabase();
    const { error } = edit ? await sb.from("subscriptions").update(row).eq("id", edit.id) : await sb.from("subscriptions").insert(row);
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    await log(edit ? "info" : "add", edit ? "Subscription updated" : "Subscription added", `${row.name} · ${inr(cost)}/${f.billing_cycle === "yearly" ? "yr" : "mo"}`);
    await reload();
    setBusy(false);
    onSaved?.(edit ? `${row.name} updated` : `${row.name} added`);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? `Edit ${edit.name}` : "Add subscription"}
      subtitle="What you pay, for how many seats, and when it renews."
      width={640}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? "Saving…" : edit ? "Save changes" : "Add subscription"}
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
        <Input label="App name" placeholder="e.g. Figma Professional" value={f.name} onChange={(e) => set("name", e.target.value)} autoFocus className="sm:col-span-2" />
        <Select label="Category" value={f.category} onChange={(e) => set("category", e.target.value)} options={CATEGORIES} />
        <Input label="Plan" placeholder="e.g. Business" value={f.plan} onChange={(e) => set("plan", e.target.value)} />
        <Select
          label="Billing"
          value={f.billing_cycle}
          onChange={(e) => set("billing_cycle", e.target.value as Form["billing_cycle"])}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly" },
          ]}
        />
        <Input
          label={f.billing_cycle === "yearly" ? "Cost per year (₹)" : "Cost per month (₹)"}
          inputMode="decimal"
          placeholder="36000"
          value={f.cost}
          onChange={(e) => set("cost", e.target.value)}
          hint={cost ? (f.billing_cycle === "yearly" ? `${inr(cost / 12)} a month` : `${inr(cost * 12)} a year`) : undefined}
        />
        <Input label="Seats" type="number" min={1} value={f.seats_total} onChange={(e) => set("seats_total", e.target.value)} hint={cost ? `${inr((f.billing_cycle === "yearly" ? cost / 12 : cost) / seats)} per seat a month` : undefined} />
        <Input label="Next renewal" type="date" value={f.renewal_date} onChange={(e) => set("renewal_date", e.target.value)} />
        <Select label="Team" value={f.department} onChange={(e) => set("department", e.target.value)} options={DEPARTMENTS} />
        <Input label="Owner" placeholder="Who manages it" value={f.owner_name} onChange={(e) => set("owner_name", e.target.value)} />
        <Input label="Payment method" placeholder="e.g. HDFC Visa •• 1190" value={f.payment_method} onChange={(e) => set("payment_method", e.target.value)} className="sm:col-span-2" hint="Only a label to recognise the card. Never enter full card numbers." />
        <label className="flex items-center gap-2.5 text-[14px] text-ink sm:col-span-2">
          <input type="checkbox" checked={f.auto_renew} onChange={(e) => set("auto_renew", e.target.checked)} className="size-4 accent-violet" />
          Renews automatically
        </label>
        <label className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-[13px] font-medium text-ink-2">Notes</span>
          <textarea
            value={f.notes}
            onChange={(e) => set("notes", e.target.value)}
            rows={2}
            className="rounded-[12px] border border-white bg-white/85 px-3.5 py-2.5 text-[14px] outline-none focus:border-violet"
          />
        </label>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
