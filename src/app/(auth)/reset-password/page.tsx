"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell, GlassCard, Notice, Panel, PasswordField } from "@/components/auth/ui";
import { supabase } from "@/lib/supabase/client";
import { friendlyError, routeForMe } from "@/lib/flow";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    if (password.length < 8) return setError("Use at least 8 characters.");
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password });
    if (error) {
      setBusy(false);
      return setError(friendlyError(error.message));
    }
    router.replace(await routeForMe());
  }

  return (
    <AuthShell
      onSubmit={save}
      eyebrow="Reset password"
      title="Choose a new password"
      subtitle="You’ll use it the next time you sign in."
      primary={{ label: "Save password", submit: true, loading: busy }}
      panel={
        <Panel title="Welcome back" text="Set a new password and we’ll take you to your company.">
          <GlassCard label="Tip">
            <p className="text-[14px] text-ink/80">Use 12 or more characters with a mix of letters and numbers.</p>
          </GlassCard>
        </Panel>
      }
    >
      {error && <Notice>{error}</Notice>}
      <PasswordField label="New password" value={password} onChange={setPassword} strength autoComplete="new-password" />
    </AuthShell>
  );
}
