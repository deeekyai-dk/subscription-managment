import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy · Subnex beta" };

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "This is a beta",
    body: [
      "Subnex is in early testing. Things may change, break or be reset while we improve it.",
      "Please use test or non-sensitive data. Don’t enter passwords, full card numbers or anything confidential.",
    ],
  },
  {
    title: "What we store",
    body: [
      "Your name, work email and sign-in details, and the company you join.",
      "What your team adds: subscriptions, costs, renewal dates, employees, seat assignments, invoices and reports.",
      "For payment methods we keep only a label, the card brand, the last 4 digits and the expiry. We never store full card numbers or CVVs.",
    ],
  },
  {
    title: "Who can see it",
    body: [
      "Only people in your company workspace. Each company’s data is kept separate.",
      "Everyone in the workspace can view it. Only owners, admins, finance and managers can change it.",
      "We don’t sell your data or share it with advertisers. It is stored with our hosting and database providers (Vercel and Supabase).",
    ],
  },
  {
    title: "Removing your data",
    body: [
      "Admins can clear workspace data in Settings › Workspace data at any time.",
      "To delete your account or your whole company, contact the person who invited you to the beta and we’ll remove it.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-[#F6F4FD] px-5 py-12 text-[#1E1A2E]">
      <div className="mx-auto max-w-[640px]">
        <Link href="/" className="text-[14px] font-semibold text-[#7156D9] hover:underline">
          ← Back to Subnex
        </Link>
        <h1 className="mt-6 text-[32px] font-bold leading-tight">Privacy, in plain words</h1>
        <p className="mt-2 text-[15px] text-[#4D4766]">Short version: your data is yours, it stays in your workspace, and we keep as little as we need.</p>
        <div className="mt-8 flex flex-col gap-4">
          {SECTIONS.map((s) => (
            <section key={s.title} className="rounded-[20px] border border-white bg-white/80 p-5 shadow-[0_10px_30px_-18px_rgba(40,20,120,0.35)]">
              <h2 className="text-[18px] font-bold">{s.title}</h2>
              <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[14px] leading-6 text-[#4D4766]">
                {s.body.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-8 text-[12px] text-[#7A7494]">Last updated December 2026.</p>
      </div>
    </main>
  );
}
