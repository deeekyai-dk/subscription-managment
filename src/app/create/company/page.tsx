import type { Metadata } from "next";
import { CompanyDetails } from "@/components/auth/CreateFlow";

export const metadata: Metadata = { title: "Company details · Subnex" };

export default function Page() {
  return <CompanyDetails />;
}
