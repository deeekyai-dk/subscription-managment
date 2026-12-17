import { NextResponse, type NextRequest } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";

/**
 * Emails invite links. Needs RESEND_API_KEY (and optionally INVITE_FROM) in the
 * Vercel project. Without it, nothing is sent and the app shows the links to copy.
 */
export async function POST(request: NextRequest) {
  const { ids } = (await request.json().catch(() => ({}))) as { ids?: string[] };
  if (!Array.isArray(ids) || ids.length === 0) return NextResponse.json({ sent: 0, configured: Boolean(process.env.RESEND_API_KEY) });

  const sb = await serverSupabase();
  const { data: claims } = await sb.auth.getClaims();
  if (!claims?.claims) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  // Row level security only returns invites of companies this person administers.
  const { data: invites, error } = await sb
    .from("invites")
    .select("id, email, full_name, token, companies(name)")
    .in("id", ids.slice(0, 50));
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ sent: 0, configured: false });

  const from = process.env.INVITE_FROM || "Subnex <onboarding@resend.dev>";
  const origin = request.nextUrl.origin;
  let sent = 0;
  for (const inv of invites ?? []) {
    const company = (inv.companies as unknown as { name: string } | null)?.name ?? "your company";
    const link = `${origin}/invite/${inv.token}`;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: inv.email,
        subject: `You're invited to join ${company} on Subnex`,
        html: `<p>Hi${inv.full_name ? " " + escapeHtml(inv.full_name) : ""},</p><p>You've been invited to join <b>${escapeHtml(company)}</b> on Subnex, where your team tracks its software subscriptions.</p><p><a href="${link}">Accept the invite</a></p><p>The link expires in 7 days.</p>`,
      }),
    });
    if (res.ok) sent++;
  }
  return NextResponse.json({ sent, configured: true });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
