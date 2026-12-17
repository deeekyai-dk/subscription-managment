"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { myMemberships, type Membership } from "@/lib/flow";

export type Me = { id: string; email: string; name: string };

/** Signed-in person plus their company memberships (null while loading). */
export function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  const [memberships, setMemberships] = useState<Membership[] | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase().auth.getUser();
      const u = data.user;
      if (!u || !alive) return;
      const name = (u.user_metadata?.full_name as string) || (u.user_metadata?.name as string) || u.email?.split("@")[0] || "";
      setMe({ id: u.id, email: u.email ?? "", name });
      try {
        const list = await myMemberships();
        if (alive) setMemberships(list);
      } catch {
        if (alive) setMemberships([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [tick]);

  return { me, memberships, reload: () => setTick((t) => t + 1) };
}
