import type { Metadata } from "next";
import { SignIn } from "@/components/auth/Entry";

export const metadata: Metadata = { title: "Sign in · Subnex" };

export default function Home() {
  return <SignIn />;
}
