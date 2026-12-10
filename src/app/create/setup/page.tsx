import type { Metadata } from "next";
import { Onboarding } from "@/components/onboarding/Onboarding";

export const metadata: Metadata = { title: "Set up your workspace · Subnex" };

export default function Page() {
  return <Onboarding next="/create/invite" />;
}
