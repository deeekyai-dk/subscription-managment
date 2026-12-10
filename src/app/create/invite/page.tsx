import type { Metadata } from "next";
import { InviteTeam } from "@/components/auth/CreateFlow";

export const metadata: Metadata = { title: "Invite your team · Subnex" };

export default function Page() {
  return <InviteTeam />;
}
