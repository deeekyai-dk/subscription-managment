import type { Metadata } from "next";
import { AcceptInvite } from "@/components/auth/JoinFlow";

export const metadata: Metadata = { title: "Join Acme Inc · Subnex" };

export default function Page() {
  return <AcceptInvite />;
}
