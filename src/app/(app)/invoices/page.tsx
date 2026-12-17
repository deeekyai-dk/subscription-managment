"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Card, CardHeader, EmptyState, Modal, PageHeader, SearchBox, StatusPill, Toast, ViewAll } from "@/components/app/ui";
import { SampleDataBanner } from "@/components/app/SampleData";
import { CardVisual, InvoiceForm, MethodForm, printInvoice } from "@/components/app/Billing";
import { FilterChips, Pager } from "@/components/app/Pager";
import { VendorMark } from "@/components/app/VendorMark";
import { useWorkspace } from "@/components/app/Workspace";
import { supabase } from "@/lib/supabase/client";
import { downloadFile, fmtDate, inr, monthKey, toCSV, toISODate, today, type Invoice, type PaymentMethod } from "@/lib/data";

type Filter = "all" | "paid" | "upcoming" | "failed";
const PAGE = 6;

export default function InvoicesPage() {
  const { data, canEdit, reload, log } = useWorkspace();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [method, setMethod] = useState<{ edit: PaymentMethod | null } | null>(null);
  const [invoice, setInvoice] = useState<{ edit: Invoice | null } | null>(null);
  const [manage, setManage] = useState(false);
  const [payAll, setPayAll] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const subName = useMemo(() => new Map(data.subscriptions.map((s) => [s.id, s])), [data.subscriptions]);
  const nameOf = (i: Invoice) => (i.subscription_id && subName.get(i.subscription_id)?.name) || "Other";
  const paidWith = (i: Invoice) => (i.payment_method && i.payment_method !== "Card" ? i.payment_method : (i.subscription_id && subName.get(i.subscription_id)?.payment_method) || i.payment_method || "—");

  const key = monthKey(today());
  const month = data.invoices.filter((i) => i.issued_on.startsWith(key));
  const sum = (l: Invoice[]) => l.reduce((a, i) => a + i.amount, 0);
  const paid = sum(month.filter((i) => i.status === "paid"));
  const upcoming = sum(month.filter((i) => i.status === "upcoming"));
  const failedM = sum(month.filter((i) => i.status === "failed"));
  const billed = paid + upcoming + failedM;
  const failed = data.invoices.filter((i) => i.status === "failed");
  const due = data.invoices.filter((i) => i.status !== "paid");

  const counts = { all: data.invoices.length, paid: data.invoices.filter((i) => i.status === "paid").length, upcoming: data.invoices.filter((i) => i.status === "upcoming").length, failed: failed.length };
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data.invoices
      .filter((i) => filter === "all" || i.status === filter)
      .filter((i) => !s || `${i.number} ${nameOf(i)} ${paidWith(i)}`.toLowerCase().includes(s))
      .sort((a, b) => (b.issued_on + (b.number ?? "")).localeCompare(a.issued_on + (a.number ?? "")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.invoices, filter, q]);
  useEffect(() => setPage(1), [filter, q]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);

  async function markPaid(list: Invoice[]) {
    setBusy(list.length === 1 ? list[0].id : "all");
    const { error } = await supabase()
      .from("invoices")
      .update({ status: "paid", paid_on: toISODate(today()) })
      .in("id", list.map((i) => i.id));
    setBusy(null);
    if (error) return setToast(error.message);
    await log("done", list.length === 1 ? "Payment recorded" : "Payments recorded", list.length === 1 ? `${nameOf(list[0])} · ${inr(list[0].amount)}` : `${list.length} invoices · ${inr(sum(list))}`);
    await reload();
    setPayAll(false);
    setToast(list.length === 1 ? `${nameOf(list[0])} marked as paid` : `${list.length} invoices marked as paid`);
  }

  function exportCsv() {
    downloadFile(
      `subnex-invoices-${toISODate(today())}.csv`,
      toCSV(rows.map((i) => ({ invoice: i.number, app: nameOf(i), issued_on: i.issued_on, due_on: i.due_on, paid_on: i.paid_on, amount: i.amount, paid_with: paidWith(i), status: i.status === "upcoming" ? "due" : i.status }))),
    );
  }

  const monthName = today().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const methods = [...data.methods].sort((a, b) => Number(b.is_default) - Number(a.is_default));

  return (
    <>
      <PageHeader
        title="Invoices & payments"
        subtitle={
          data.invoices.length
            ? `${inr(billed)} billed this month.${failed.length ? ` ${failed.length} ${failed.length === 1 ? "payment" : "payments"} failed and ${failed.length === 1 ? "needs" : "need"} attention.` : " Nothing failed."}`
            : "Every bill from your software vendors, and how it was paid."
        }
        actions={
          <>
            <Button variant="secondary" icon={<Icon.Report size={18} />} onClick={exportCsv} disabled={!rows.length}>
              Export
            </Button>
            {canEdit && (
              <Button variant="secondary" icon={<Icon.Plus size={18} />} onClick={() => setInvoice({ edit: null })}>
                Add invoice
              </Button>
            )}
            {canEdit && due.length > 0 && (
              <Button icon={<Icon.Card size={18} />} onClick={() => setPayAll(true)}>
                Mark all due paid
              </Button>
            )}
          </>
        }
      />

      <SampleDataBanner />

      <div className="grid gap-4 xl:grid-cols-[740fr_400fr]">
        <Card>
          <CardHeader
            icon={<Icon.Card size={20} />}
            title="Payment methods"
            subtitle="Cards and accounts used for renewals"
            action={methods.length > 0 ? <ViewAll onClick={() => setManage(true)}>Manage</ViewAll> : undefined}
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            {methods.slice(0, 2).map((m, i) => (
              <CardVisual key={m.id} m={m} index={i} onClick={canEdit ? () => setMethod({ edit: m }) : undefined} />
            ))}
            {canEdit && (
              <button
                type="button"
                onClick={() => setMethod({ edit: null })}
                className="flex h-[190px] flex-col items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-violet/35 px-6 text-center hover:bg-white/40 sm:w-[160px]"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-white text-violet">
                  <Icon.Plus size={20} />
                </span>
                <span className="text-[14px] font-semibold text-violet">Add method</span>
                <span className="text-[12px] text-muted">Card, UPI or bank</span>
              </button>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader icon={<Icon.Invoice size={20} />} color="orange" title="Billed this month" subtitle={monthName} />
          <span className="text-[30px] font-bold text-ink">{inr(billed)}</span>
          <div className="flex h-2 gap-1.5">
            {billed === 0 ? (
              <span className="flex-1 rounded-full bg-[#D8D5E7]" />
            ) : (
              [
                [paid, "#16996A"],
                [upcoming, "#F5902A"],
                [failedM, "#FF4F79"],
              ]
                .filter(([v]) => v)
                .map(([v, c]) => <span key={c as string} className="rounded-full" style={{ flex: v as number, background: c as string }} />)
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Paid", paid, "#16996A"],
              ["Due", upcoming, "#F5902A"],
              ["Failed", failedM, "#FF4F79"],
            ].map(([l, v, c]) => (
              <span key={l as string} className="flex flex-col">
                <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
                  <span className="size-2 rounded-full" style={{ background: c as string }} />
                  {l}
                </span>
                <span className="text-[15px] font-semibold text-ink">{inr(v as number)}</span>
              </span>
            ))}
          </div>
          {failed[0] && (
            <div className="mt-auto flex items-center gap-3 rounded-[14px] border border-[#FF4F79]/30 bg-[#FFE8EC]/70 p-3">
              <VendorMark vendor={subName.get(failed[0].subscription_id ?? "")?.vendor} name={nameOf(failed[0])} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-[#DB334D]">{nameOf(failed[0])} payment failed</span>
                <span className="block truncate text-[12px] text-ink-2">
                  {inr(failed[0].amount)} · {paidWith(failed[0])}
                </span>
              </span>
              {canEdit && (
                <Button className="!h-8 !px-3 !text-[13px]" disabled={busy === failed[0].id} onClick={() => markPaid([failed[0]])}>
                  Mark paid
                </Button>
              )}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardHeader icon={<Icon.Chart size={20} />} title="Invoices" subtitle="All bills from your software vendors" />
          <div className="flex flex-wrap items-center gap-2">
            <FilterChips
              value={filter}
              onChange={setFilter}
              items={[
                { id: "all", label: "All", count: counts.all },
                { id: "paid", label: "Paid", count: counts.paid },
                { id: "upcoming", label: "Due", count: counts.upcoming },
                { id: "failed", label: "Failed", count: counts.failed },
              ]}
            />
            <div className="w-full sm:w-[220px]">
              <SearchBox value={q} onChange={setQ} placeholder="Search invoices" />
            </div>
          </div>
        </div>
        {shown.length === 0 ? (
          <EmptyState icon={<Icon.Invoice size={22} />} title={q || filter !== "all" ? "No invoices match" : "No invoices yet"} text={q || filter !== "all" ? "Try a different search or filter." : "Add vendor bills as they come in, or load sample data to explore."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead>
                <tr className="border-b border-ink/8 text-left text-[11px] uppercase tracking-[0.06em] text-muted">
                  <th className="py-2 font-medium">Invoice</th>
                  <th className="py-2 font-medium">Vendor</th>
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 font-medium">Amount</th>
                  <th className="py-2 font-medium">Paid with</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {shown.map((i) => {
                  const s = subName.get(i.subscription_id ?? "");
                  return (
                    <tr key={i.id} className={canEdit ? "cursor-pointer hover:bg-white/40" : ""} onClick={canEdit ? () => setInvoice({ edit: i }) : undefined}>
                      <td className="py-2.5 pr-3 text-[14px] text-ink-2">{i.number ?? "—"}</td>
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-3">
                          <VendorMark vendor={s?.vendor} name={nameOf(i)} size={30} />
                          <span className="truncate text-[15px] font-semibold text-ink">{nameOf(i)}</span>
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-[14px] text-ink-2">{fmtDate(i.issued_on)}</td>
                      <td className="py-2.5 pr-3 text-[15px] font-semibold text-ink">{inr(i.amount)}</td>
                      <td className="py-2.5 pr-3 text-[14px] text-ink-2">{paidWith(i)}</td>
                      <td className="py-2.5 pr-3">
                        {i.status === "paid" ? (
                          <StatusPill tone="green">Paid</StatusPill>
                        ) : i.status === "failed" ? (
                          <StatusPill tone="red">Failed</StatusPill>
                        ) : (
                          <StatusPill tone="orange">Due {fmtDate(i.due_on ?? i.issued_on, { month: "short", day: "numeric" })}</StatusPill>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <span className="flex items-center justify-end gap-3">
                          {canEdit && i.status !== "paid" && (
                            <button
                              type="button"
                              disabled={busy === i.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                markPaid([i]);
                              }}
                              className="text-[13px] font-medium text-[#16996A] hover:underline"
                            >
                              Mark paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              printInvoice(i, nameOf(i), data.company.name);
                            }}
                            className="flex items-center gap-1 text-[13px] font-medium text-violet hover:underline"
                          >
                            <Icon.File size={15} /> PDF
                          </button>
                        </span>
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
              Showing {shown.length} of {rows.length} {rows.length === 1 ? "invoice" : "invoices"}
            </span>
            <Pager page={page} pages={pages} onPage={setPage} />
          </div>
        )}
      </Card>

      {payAll && (
        <Modal
          open
          onClose={() => setPayAll(false)}
          title={`Mark ${due.length} ${due.length === 1 ? "invoice" : "invoices"} as paid?`}
          subtitle={`${inr(sum(due))} in total. This records the payments in Subnex; it doesn’t charge any card.`}
          footer={
            <>
              <Button variant="secondary" onClick={() => setPayAll(false)}>
                Cancel
              </Button>
              <Button onClick={() => markPaid(due)} disabled={busy === "all"}>
                {busy === "all" ? "Saving…" : "Mark paid"}
              </Button>
            </>
          }
        >
          <ul className="flex max-h-[300px] flex-col divide-y divide-ink/6 overflow-y-auto rounded-[14px] bg-white/70">
            {due.map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-3.5 py-2.5 text-[14px]">
                <VendorMark vendor={subName.get(i.subscription_id ?? "")?.vendor} name={nameOf(i)} size={24} />
                <span className="flex-1 truncate text-ink">{nameOf(i)}</span>
                <span className="text-[12px] text-muted">{i.status === "failed" ? "Failed" : `Due ${fmtDate(i.due_on, { month: "short", day: "numeric" })}`}</span>
                <span className="font-semibold text-ink">{inr(i.amount)}</span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {manage && (
        <Modal open onClose={() => setManage(false)} title="Payment methods" subtitle="Tap one to edit, set as default or remove.">
          <ul className="flex flex-col gap-2">
            {methods.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => {
                    setManage(false);
                    setMethod({ edit: m });
                  }}
                  className="flex w-full items-center gap-3 rounded-[12px] bg-white/75 px-3.5 py-3 text-left hover:bg-white"
                >
                  <Icon.Card size={18} className="text-violet" />
                  <span className="flex-1 text-[14px] text-ink">{m.label}</span>
                  {m.is_default && <StatusPill tone="violet">Default</StatusPill>}
                  {m.exp_month && m.exp_year && (
                    <span className="text-[12px] text-muted">
                      {String(m.exp_month).padStart(2, "0")}/{String(m.exp_year).slice(-2)}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      <MethodForm open={!!method} edit={method?.edit} onClose={() => setMethod(null)} onToast={setToast} />
      <InvoiceForm open={!!invoice} edit={invoice?.edit} onClose={() => setInvoice(null)} onToast={setToast} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
