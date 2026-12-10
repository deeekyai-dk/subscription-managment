import type { Metadata } from "next";
import { GetStarted } from "@/components/auth/Entry";

export const metadata: Metadata = { title: "Get started · Subnex" };

export default function Page() {
  return <GetStarted />;
}
