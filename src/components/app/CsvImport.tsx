"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Modal } from "@/components/app/ui";
import { useWorkspace } from "@/components/app/Workspace";
import { vendorKey } from "@/components/app/VendorMark";
import { supabase } from "@/lib/supabase/client";
import { downloadFile, inr, parseCSV, toISODate } from "@/lib/data";

export type CsvKind = "subscriptions" | "employees";

const TEMPLATES: Record<CsvKind, string> = {
  subscriptions:
    "name,plan,category,billing_cycle,cost,seats,renewal_date,department,owner,payment_method\nFigma Professional,Professional,Design & creative,monthly,36000,10,2027-01-12,Design,Priya Nair,HDFC Visa •• 1190\nMicrosoft 365 Business,Business Standard,Productivity & office,yearly,1440000,40,2026-12-31,Operations,Rahul Joseph,Corporate Amex •• 4821\n",
  employees: "full_name,email,department,title,start_date\nArjun Kumar,arjun@acme.com,Engineering,Engineer,2025-04-01\nMeera Shah,meera@acme.com,Finance,Accountant,2024-11-15\n",
};

const ALIASES: Record<string, string[]> = {
  name: ["name", "app", "application", "tool", "subscription", "app name"],
  plan: ["plan", "tier", "edition"],
  category: ["category", "type"],
  billing_cycle: ["billing_cycle", "billing", "cycle", "frequency", "interval"],
  cost: ["cost", "price", "amount", "cost per period", "monthly cost", "yearly cost"],
  seats: ["seats", "licenses", "licences", "seat count", "users"],
  renewal_date: ["renewal_date", "renewal", "renews", "next renewal", "renewal date"],
  department: ["department", "team", "dept"],
  owner: ["owner", "owner_name", "manager"],
  payment_method: ["payment_method", "payment", "card"],
  full_name: ["full_name", "name", "employee", "full name"],
  email: ["email", "work email", "e-mail"],
  title: ["title", "job title", "role", "designation"],
  start_date: ["start_date", "start", "joined", "joining date", "start date"],
};

function normDate(v: string) {
  const t = v.trim();
  if (!t) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const dmy = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : toISODate(d);
}

export function CsvImport({ kind, open, onClose, onDone }: { kind: CsvKind; open: boolean; onClose: () => void; onDone: (msg: string) => void }) {
  const { membership, reload, log } = useWorkspace();
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function reset() {
    setRows([]);
    setProblems([]);
    setFileName(null);
  }

  function read(text: string) {
    const grid = parseCSV(text);
    if (grid.length < 2) {
      setRows([]);
      return setProblems(["The file needs a header row and at least one data row."]);
    }
    const header = grid[0].map((h) => h.trim().toLowerCase());
    const col = (field: string) => header.findIndex((h) => ALIASES[field].includes(h));
    const out: Record<string, unknown>[] = [];
    const errs: string[] = [];
    grid.slice(1).forEach((r, i) => {
      const get = (f: string) => {
        const c = col(f);
        return c >= 0 ? (r[c] ?? "").trim() : "";
      };
      const line = i + 2;
      if (kind === "subscriptions") {
        const name = get("name");
        const cost = Number(get("cost").replace(/[^\d.]/g, ""));
        if (!name) return errs.push(`Row ${line}: missing app name`);
        if (!cost) return errs.push(`Row ${line} (${name}): missing cost`);
        const cyc = get("billing_cycle").toLowerCase();
        out.push({
          company_id: membership.company_id,
          name,
          vendor: vendorKey(null, name) ?? name.split(" ")[0].toLowerCase(),
          plan: get("plan") || null,
          category: get("category") || "Other",
          billing_cycle: cyc.startsWith("y") || cyc.startsWith("a") ? "yearly" : "monthly",
          cost,
          seats_total: Math.max(1, Math.round(Number(get("seats")) || 1)),
          renewal_date: normDate(get("renewal_date")),
          department: get("department") || null,
          owner_name: get("owner") || null,
          payment_method: get("payment_method") || null,
        });
      } else {
        const name = get("full_name");
        if (!name) return errs.push(`Row ${line}: missing name`);
        out.push({
          company_id: membership.company_id,
          full_name: name,
          email: get("email") || null,
          department: get("department") || null,
          title: get("title") || null,
          start_date: normDate(get("start_date")),
          status: "active",
        });
      }
    });
    if (col(kind === "subscriptions" ? "name" : "full_name") < 0) errs.unshift(`No “${kind === "subscriptions" ? "name" : "full_name"}” column found. Download the template to see the columns.`);
    setRows(out);
    setProblems(errs);
  }

  async function importRows() {
    setBusy(true);
    const { error } = await supabase().from(kind).insert(rows);
    if (error) {
      setBusy(false);
      return setProblems([error.message]);
    }
    await log("add", `${rows.length} ${kind} imported`, fileName ?? "CSV");
    await reload();
    setBusy(false);
    onDone(`${rows.length} ${kind} imported`);
    reset();
    onClose();
  }

  const total = kind === "subscriptions" ? rows.reduce((a, r) => a + (r.billing_cycle === "yearly" ? Number(r.cost) / 12 : Number(r.cost)), 0) : 0;

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title={kind === "subscriptions" ? "Import subscriptions" : "Import employees"}
      subtitle="Upload a CSV file exported from a spreadsheet, finance tool or HR system."
      footer={
        <>
          <Button variant="secondary" icon={<Icon.Download size={16} />} onClick={() => downloadFile(`subnex-${kind}-template.csv`, TEMPLATES[kind])}>
            Template
          </Button>
          <Button disabled={!rows.length || busy} onClick={importRows}>
            {busy ? "Importing…" : rows.length ? `Import ${rows.length} ${rows.length === 1 ? "row" : "rows"}` : "Import"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-[16px] border-2 border-dashed border-violet/35 bg-white/60 px-6 py-8 text-center hover:bg-white/80">
          <Icon.Upload size={26} className="text-violet" />
          <span className="text-[14px] font-medium text-ink">{fileName ?? "Choose a CSV file"}</span>
          <span className="text-[12px] text-muted">
            {kind === "subscriptions" ? "Columns: name, cost, billing_cycle, seats, renewal_date, and more" : "Columns: full_name, email, department, title, start_date"}
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setFileName(f.name);
              read(await f.text());
            }}
          />
        </label>
        {rows.length > 0 && (
          <div className="rounded-[14px] bg-[#E3F7EE] px-4 py-3 text-[13px] text-[#0F6B4A]">
            {rows.length} {rows.length === 1 ? "row is" : "rows are"} ready to import
            {kind === "subscriptions" ? `, about ${inr(total)} a month in total.` : "."}
          </div>
        )}
        {problems.length > 0 && (
          <div className="max-h-40 overflow-y-auto rounded-[14px] bg-[#FFE8EC] px-4 py-3 text-[13px] text-[#A3243A]">
            <p className="font-semibold">{problems.length === 1 ? "1 row was skipped" : `${problems.length} problems`}</p>
            <ul className="mt-1 list-disc pl-4">
              {problems.slice(0, 20).map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}
