import { redirect } from "next/navigation";

// The role question now comes first in the join flow (/start/role).
export default function RolePage() {
  redirect("/dashboard");
}
