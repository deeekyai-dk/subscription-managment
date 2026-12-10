import type { Metadata } from "next";
import { VerifyEmail } from "@/components/auth/CreateFlow";

export const metadata: Metadata = { title: "Verify your email · Subnex" };

export default function Page() {
  return <VerifyEmail path="create" />;
}
