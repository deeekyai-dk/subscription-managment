import type { Metadata } from "next";
import { Waiting } from "@/components/auth/JoinFlow";

export const metadata: Metadata = { title: "Waiting for approval · Subnex" };

export default function Page() {
  return <Waiting />;
}
