import type { Metadata } from "next";
import { JoinCode } from "@/components/auth/JoinFlow";

export const metadata: Metadata = { title: "Enter your company code · Subnex" };

export default function Page() {
  return <JoinCode />;
}
