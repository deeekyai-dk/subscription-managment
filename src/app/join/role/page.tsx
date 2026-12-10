import type { Metadata } from "next";
import { YourRole } from "@/components/auth/JoinFlow";

export const metadata: Metadata = { title: "Your role · Subnex" };

export default function Page() {
  return <YourRole />;
}
