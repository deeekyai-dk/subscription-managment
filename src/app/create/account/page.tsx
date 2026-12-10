import type { Metadata } from "next";
import { CreateAccount } from "@/components/auth/CreateFlow";

export const metadata: Metadata = { title: "Create your account · Subnex" };

export default function Page() {
  return <CreateAccount path="create" />;
}
