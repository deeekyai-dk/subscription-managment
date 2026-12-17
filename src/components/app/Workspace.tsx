"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase/client";
import { loadCompanyData, type CompanyData } from "@/lib/data";
import { myMemberships, type Membership } from "@/lib/flow";

type Me = { id: string; email: string; name: string };

type Ctx = {
  me: Me;
  membership: Membership;
  memberships: Membership[];
  data: CompanyData;
  isAdmin: boolean;
  canEdit: boolean;
  reload: () => Promise<void>;
  log: (kind: string, title: string, detail?: string, amount?: number) => Promise<void>;
  switchCompany: (id: string) => void;
};

const WorkspaceContext = createContext<Ctx | null>(null);

export function useWorkspace() {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error("useWorkspace must be used inside the app layout");
  return c;
}

const CURRENT_KEY = "subnex.company";

export function WorkspaceProvider({ children, loading }: { children: ReactNode; loading: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<{ me: Me; membership: Membership; memberships: Membership[]; data: CompanyData } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const sb = supabase();
    // "Keep me signed in" was off and this is a new browser session.
    if (localStorage.getItem("subnex.session-only") && !sessionStorage.getItem("subnex.alive")) {
      localStorage.removeItem("subnex.session-only");
      await sb.auth.signOut();
      router.replace("/signin");
      return;
    }
    const { data: u } = await sb.auth.getUser();
    if (!u.user) {
      router.replace("/signin");
      return;
    }
    const list = await myMemberships();
    const active = list.filter((m) => m.status === "active");
    if (!active.length) {
      router.replace(list.some((m) => m.status === "pending") ? "/onboarding/waiting" : "/onboarding/join");
      return;
    }
    const saved = localStorage.getItem(CURRENT_KEY);
    const membership = active.find((m) => m.company_id === saved) ?? active[active.length - 1];
    const isAdmin = membership.role === "owner" || membership.role === "admin";
    const data = await loadCompanyData(membership.company_id, isAdmin);
    const meta = u.user.user_metadata ?? {};
    setState({
      me: { id: u.user.id, email: u.user.email ?? "", name: (meta.full_name as string) || (meta.name as string) || (u.user.email ?? "").split("@")[0] },
      membership,
      memberships: list,
      data,
    });
  }, [router]);

  useEffect(() => {
    load().catch((e: Error) => setError(e.message));
  }, [load]);

  if (error)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-lavender p-6 text-center">
        <p className="text-[18px] font-semibold text-ink">We couldn’t load your workspace</p>
        <p className="max-w-md text-[14px] text-ink/65">{error}</p>
        <button type="button" onClick={() => location.reload()} className="rounded-[12px] bg-violet px-5 py-2.5 text-[14px] font-medium text-white">
          Try again
        </button>
      </div>
    );
  if (!state) return <>{loading}</>;

  const isAdmin = state.membership.role === "owner" || state.membership.role === "admin";
  const ctx: Ctx = {
    ...state,
    isAdmin,
    canEdit: isAdmin || state.membership.role === "finance" || state.membership.role === "manager",
    reload: async () => {
      const data = await loadCompanyData(state.membership.company_id, isAdmin);
      setState((s) => (s ? { ...s, data } : s));
    },
    log: async (kind, title, detail, amount) => {
      await supabase().from("activity").insert({ company_id: state.membership.company_id, kind, title, detail, actor: state.me.id, amount: amount ?? null });
    },
    switchCompany: (id) => {
      localStorage.setItem(CURRENT_KEY, id);
      setState(null);
      load().catch((e: Error) => setError(e.message));
    },
  };
  return <WorkspaceContext.Provider value={ctx}>{children}</WorkspaceContext.Provider>;
}
