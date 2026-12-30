import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth.js";
import { hasPermission } from "@/lib/permissions.js";
import SystemStatusClient from "@/components/SystemStatusClient.jsx";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "System Status — Gadaa AI Support",
};

export default async function SystemStatusPage() {
  const auth = await getCurrentSession();
  if (!auth) redirect("/login");
  if (!hasPermission(auth.admin.role, "system.view")) {
    redirect("/dashboard");
  }

  return <SystemStatusClient />;
}
