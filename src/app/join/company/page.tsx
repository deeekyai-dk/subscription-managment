import type { Metadata } from "next";
import { CompanyFound } from "@/components/auth/JoinFlow";

export const metadata: Metadata = { title: "Join your company · Subnex" };

export default function Page() {
  return <CompanyFound />;
}
