"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Input, Modal, Select } from "@/components/app/ui";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { fmtDate, inr, toISODate, today, type Invoice, type PaymentMethod } from "@/lib/data";

export const BRANDS = [
  { value: "visa", label: "Visa" },
  { value: "mastercard", label: "Mastercard" },
  { value: "amex", label: "Amex" },
  { value: "rupay", label: "RuPay" },
  { value: "other", label: "Other card" },
];

export function methodLabel(m: Pick<PaymentMethod, "kind" | "brand" | "last4" | "label">) {
  if (m.kind === "card" && m.last4) return `${BRANDS.find((b) => b.value === m.brand)?.label ?? "Card"} •• ${m.last4}`;
  return m.label;
}

/** The card picture used on the Invoices page. Shows only brand, last 4 and expiry. */
export function CardVisual({ m, index, onClick }: { m: PaymentMethod; index: number; onClick?: () => void }) {
  const bg = m.is_default
    ? "linear-gradient(135deg,#7156D9,#A68AF8)"
    : index % 2
      ? "linear-gradient(135deg,#0DA699,#2DD4BF)"
      : "linear-gradient(135deg,#1E1A2E,#3B3552)";
  const name = m.kind === "card" ? `${BRANDS.find((b) => b.value === m.brand)?.label ?? "Card"}${m.label.toLowerCase().includes("corporate") ? " Corporate" : ""}` : m.kind === "upi" ? "UPI" : "Bank account";
  return (
    <button type="button" onClick={onClick} className="relative flex h-[190px] min-w-0 flex-1 flex-col justify-between overflow-hidden rounded-[18px] p-5 text-left text-white shadow-[0_12px_24px_-10px_rgba(40,20,120,0.45)]" style={{ background: bg }}>
      <span className="pointer-events-none absolute -right-10 -top-14 size-[150px] rounded-full bg-white/10" />
      <span className="relative flex items-center justify-between gap-2">
        <span className="truncate text-[15px] font-semibold">{name}</span>
        {m.is_default && <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-semibold">Default</span>}
      </span>
      {m.kind === "card" ? <span className="relative h-6 w-9 rounded-[6px] bg-gradient-to-br from-[#F7D774] to-[#D9A93A]" /> : <Icon.Building size={24} className="relative" />}
      <span className="relative whitespace-nowrap text-[16px] font-semibold tracking-[0.12em]">{m.last4 ? `•••• •••• •••• ${m.last4}` : m.label}</span>
      <span className="relative flex items-end justify-between text-[11px] text-white/75">
        <span>
          Card holder
          <span className="block truncate text-[14px] font-semibold text-white">{m.holder ?? "—"}</span>
        </span>
        {m.exp_month && m.exp_year && (
          <span className="text-right">
            Expires
            <span className="block text-[14px] font-semibold text-white">
              {String(m.exp_month).padStart(2, "0")}/{String(m.exp_year).slice(-2)}
            </span>
          </span>
        )}
      </span>
    </button>
  );
}

type MForm = { kind: PaymentMethod["kind"]; brand: string; last4: string; label: string; holder: string; exp: string; is_default: boolean };

export function MethodForm({ open, edit, onClose, onToast }: { open: boolean; edit?: PaymentMethod | null; onClose: () => void; onToast: (m: string) => void }) {
  const { data, membership, reload, log } = useWorkspace();
  const [f, setF] = useState<MForm>({ kind: "card", brand: "visa", last4: "", label: "", holder: "", exp: "", is_default: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setError(null);
    setF(
      edit
        ? {
            kind: edit.kind,
            brand: edit.brand ?? "visa",
            last4: edit.last4 ?? "",
            label: edit.label,
            holder: edit.holder ?? "",
            exp: edit.exp_month && edit.exp_year ? `${String(edit.exp_month).padStart(2, "0")}/${String(edit.exp_year).slice(-2)}` : "",
            is_default: edit.is_default,
          }
        : { kind: "card", brand: "visa", last4: "", label: "", holder: data.company.name, exp: "", is_default: data.methods.length === 0 },
    );
  }, [open, edit, data.company.name, data.methods.length]);
  const set = <K extends keyof MForm>(k: K, v: MForm[K]) => setF((p) => ({ ...p, [k]: v }));

  async function save() {
    setError(null);
    let exp_month: number | null = null;
    let exp_year: number | null = null;
    if (f.kind === "card") {
      if (!/^\d{4}$/.test(f.last4)) return setError("Enter only the last 4 digits of the card.");
      const m = f.exp.match(/^(\d{1,2})\s*\/\s*(\d{2}|\d{4})$/);
      if (f.exp && !m) return setError("Expiry looks like MM/YY.");
      if (m) {
        exp_month = Number(m[1]);
        exp_year = m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]);
        if (exp_month < 1 || exp_month > 12) return setError("Expiry month should be 01 to 12.");
      }
    } else if (f.label.trim().length < 2) return setError(f.kind === "upi" ? "Enter the UPI ID or a name for it." : "Enter a name, like “HDFC current account”.");
    setBusy(true);
    const sb = supabase();
    const row = {
      company_id: membership.company_id,
      kind: f.kind,
      brand: f.kind === "card" ? f.brand : null,
      last4: f.kind === "card" ? f.last4 : null,
      holder: f.holder.trim() || null,
      exp_month,
      exp_year,
      is_default: f.is_default,
      label: f.kind === "card" ? methodLabel({ kind: "card", brand: f.brand, last4: f.last4, label: "" }) : f.label.trim(),
    };
    if (f.is_default) await sb.from("payment_methods").update({ is_default: false }).eq("company_id", membership.company_id);
    const { error } = edit ? await sb.from("payment_methods").update(row).eq("id", edit.id) : await sb.from("payment_methods").insert(row);
    setBusy(false);
    if (error) return setError(error.message.includes("payment_methods") ? "Payment methods aren’t set up in the database yet." : error.message);
    await log("info", edit ? "Payment method updated" : "Payment method added", row.label);
    await reload();
    onToast(`${row.label} ${edit ? "updated" : "added"}`);
    onClose();
  }

  async function remove() {
    if (!edit) return;
    setBusy(true);
    const { error } = await supabase().from("payment_methods").delete().eq("id", edit.id);
    setBusy(false);
    if (error) return setError(error.message);
    await log("remove", "Payment method removed", edit.label);
    await reload();
    onToast(`${edit.label} removed`);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? "Edit payment method" : "Add payment method"}
      subtitle="A label so you know which card or account pays for what."
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {edit ? (
            <button type="button" onClick={remove} disabled={busy} className="flex items-center gap-1.5 text-[14px] font-medium text-[#DB334D] hover:underline">
              <Icon.Trash size={16} /> Remove
            </button>
          ) : (
            <span />
          )}
          <span className="flex gap-2.5">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy ? "Saving…" : edit ? "Save" : "Add method"}
            </Button>
          </span>
        </div>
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
        <p className="flex items-start gap-2 rounded-[12px] bg-violet/8 px-3.5 py-2.5 text-[13px] text-ink-2 sm:col-span-2">
          <Icon.Lock size={16} className="mt-0.5 shrink-0 text-violet" />
          Subnex never stores full card numbers or CVVs. Only the last 4 digits and expiry, so you can recognise the card.
        </p>
        <Select
          label="Type"
          value={f.kind}
          onChange={(e) => set("kind", e.target.value as MForm["kind"])}
          options={[
            { value: "card", label: "Card" },
            { value: "upi", label: "UPI" },
            { value: "bank", label: "Bank account" },
          ]}
        />
        {f.kind === "card" ? (
          <>
            <Select label="Card network" value={f.brand} onChange={(e) => set("brand", e.target.value)} options={BRANDS} />
            <Input label="Last 4 digits" inputMode="numeric" maxLength={4} placeholder="4821" value={f.last4} onChange={(e) => set("last4", e.target.value.replace(/\D/g, "").slice(0, 4))} autoComplete="off" />
            <Input label="Expiry" placeholder="MM/YY" value={f.exp} onChange={(e) => set("exp", e.target.value)} autoComplete="off" />
          </>
        ) : (
          <Input label={f.kind === "upi" ? "UPI name" : "Account name"} placeholder={f.kind === "upi" ? "e.g. Company UPI" : "e.g. HDFC current account"} value={f.label} onChange={(e) => set("label", e.target.value)} />
        )}
        <Input label="Holder" value={f.holder} onChange={(e) => set("holder", e.target.value)} className="sm:col-span-2" />
        <label className="flex items-center gap-2.5 text-[14px] text-ink sm:col-span-2">
          <input type="checkbox" checked={f.is_default} onChange={(e) => set("is_default", e.target.checked)} className="size-4 accent-violet" />
          Use for new renewals by default
        </label>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}

type IForm = { number: string; subscription_id: string; amount: string; issued_on: string; due_on: string; status: Invoice["status"]; payment_method: string };

export function InvoiceForm({ open, edit, onClose, onToast }: { open: boolean; edit?: Invoice | null; onClose: () => void; onToast: (m: string) => void }) {
  const { data, membership, reload, log } = useWorkspace();
  const subs = data.subscriptions.filter((s) => s.status !== "cancelled" || s.id === edit?.subscription_id);
  const [f, setF] = useState<IForm>({ number: "", subscription_id: "", amount: "", issued_on: "", due_on: "", status: "upcoming", payment_method: "" });
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDel(false);
    const t = toISODate(today());
    setF(
      edit
        ? {
            number: edit.number ?? "",
            subscription_id: edit.subscription_id ?? "",
            amount: String(edit.amount),
            issued_on: edit.issued_on,
            due_on: edit.due_on ?? "",
            status: edit.status,
            payment_method: edit.payment_method ?? "",
          }
        : { number: `INV-${t.slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`, subscription_id: subs[0]?.id ?? "", amount: subs[0] ? String(subs[0].cost) : "", issued_on: t, due_on: t, status: "upcoming", payment_method: subs[0]?.payment_method ?? "" },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, edit]);
  const set = <K extends keyof IForm>(k: K, v: IForm[K]) => setF((p) => ({ ...p, [k]: v }));
  const amount = Number(f.amount.replace(/[^\d.]/g, ""));

  async function save() {
    setError(null);
    if (!amount) return setError("Enter the invoice amount.");
    if (!f.issued_on) return setError("Pick the invoice date.");
    setBusy(true);
    const row = {
      company_id: membership.company_id,
      number: f.number.trim() || null,
      subscription_id: f.subscription_id || null,
      amount,
      issued_on: f.issued_on,
      due_on: f.due_on || null,
      status: f.status,
      paid_on: f.status === "paid" ? edit?.paid_on ?? toISODate(today()) : null,
      payment_method: f.payment_method.trim() || null,
    };
    const sb = supabase();
    const { error } = edit ? await sb.from("invoices").update(row).eq("id", edit.id) : await sb.from("invoices").insert(row);
    setBusy(false);
    if (error) return setError(error.message);
    const name = data.subscriptions.find((s) => s.id === row.subscription_id)?.name ?? row.number ?? "Invoice";
    await log(edit ? "info" : "add", edit ? "Invoice updated" : "Invoice added", `${name} · ${inr(amount)}`);
    await reload();
    onToast(edit ? "Invoice updated" : "Invoice added");
    onClose();
  }

  async function del() {
    if (!edit) return;
    setBusy(true);
    const { error } = await supabase().from("invoices").delete().eq("id", edit.id);
    setBusy(false);
    if (error) return setError(error.message);
    await log("remove", "Invoice deleted", `${edit.number ?? ""} · ${inr(edit.amount)}`);
    await reload();
    onToast("Invoice deleted");
    onClose();
  }

  const methods = [...new Set([...data.methods.map((m) => m.label), ...data.subscriptions.map((s) => s.payment_method).filter((x): x is string => !!x), "Bank transfer"])];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={edit ? `Invoice ${edit.number ?? ""}` : "Add invoice"}
      subtitle={edit ? `Issued ${fmtDate(edit.issued_on)}` : "Record a bill from a software vendor."}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {edit ? (
            confirmDel ? (
              <span className="flex items-center gap-2 text-[13px] text-ink">
                Delete this invoice?
                <Button variant="danger" className="!h-8 !px-3 !text-[13px]" onClick={del} disabled={busy}>
                  Delete
                </Button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmDel(true)} className="flex items-center gap-1.5 text-[14px] font-medium text-[#DB334D] hover:underline">
                <Icon.Trash size={16} /> Delete
              </button>
            )
          ) : (
            <span />
          )}
          <span className="flex gap-2.5">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy ? "Saving…" : edit ? "Save" : "Add invoice"}
            </Button>
          </span>
        </div>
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
        <Select
          label="App"
          value={f.subscription_id}
          onChange={(e) => {
            const s = data.subscriptions.find((x) => x.id === e.target.value);
            setF((p) => ({ ...p, subscription_id: e.target.value, amount: edit ? p.amount : String(s?.cost ?? ""), payment_method: edit ? p.payment_method : s?.payment_method ?? p.payment_method }));
          }}
          options={[{ value: "", label: "Other / not listed" }, ...subs.map((s) => ({ value: s.id, label: s.name }))]}
          className="sm:col-span-2"
        />
        <Input label="Invoice number" value={f.number} onChange={(e) => set("number", e.target.value)} />
        <Input label="Amount (₹)" inputMode="decimal" value={f.amount} onChange={(e) => set("amount", e.target.value)} />
        <Input label="Invoice date" type="date" value={f.issued_on} onChange={(e) => set("issued_on", e.target.value)} />
        <Input label="Due date" type="date" value={f.due_on} onChange={(e) => set("due_on", e.target.value)} />
        <Select
          label="Status"
          value={f.status}
          onChange={(e) => set("status", e.target.value as IForm["status"])}
          options={[
            { value: "upcoming", label: "Due" },
            { value: "paid", label: "Paid" },
            { value: "failed", label: "Failed" },
          ]}
        />
        <Select label="Paid with" value={f.payment_method} onChange={(e) => set("payment_method", e.target.value)} options={[{ value: "", label: "Not set" }, ...methods.map((m) => ({ value: m, label: m }))]} />
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}

/** Opens a print-ready invoice record in a new tab (Save as PDF from the print dialog). */
export function printInvoice(inv: Invoice, appName: string, company: string) {
  const w = window.open("", "_blank", "width=720,height=900");
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const row = (k: string, v: string) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`;
  w.document.write(`<!doctype html><html><head><title>${esc(inv.number ?? "Invoice")}</title>
<style>body{font-family:system-ui,sans-serif;color:#1E1A2E;padding:48px}h1{font-size:22px;margin:0}p{color:#6B6585}
table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:10px 0;border-bottom:1px solid #eee;font-size:14px}td:last-child{text-align:right;font-weight:600}
.s{display:inline-block;padding:3px 10px;border-radius:99px;background:#EDE9FB;color:#7156D9;font-size:12px}</style></head><body>
<h1>${esc(appName)}</h1><p>Invoice record · ${esc(company)}</p><span class="s">${esc(inv.status === "upcoming" ? "Due" : inv.status[0].toUpperCase() + inv.status.slice(1))}</span>
<table>${row("Invoice", inv.number ?? "—")}${row("Invoice date", fmtDate(inv.issued_on))}${row("Due date", fmtDate(inv.due_on))}${row("Paid on", inv.paid_on ? fmtDate(inv.paid_on) : "—")}${row("Paid with", inv.payment_method ?? "—")}${row("Amount", inr(inv.amount))}</table>
<p style="margin-top:32px;font-size:12px">Recorded in Subnex. The vendor's own invoice is the legal copy.</p>
<script>setTimeout(()=>print(),300)</script></body></html>`);
  w.document.close();
}
