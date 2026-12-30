import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth.js";
import { hasPermission } from "@/lib/permissions.js";
import SettingsClient from "@/components/SettingsClient.jsx";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Settings — Gadaa AI Support",
};

export default async function SettingsPage() {
  const auth = await getCurrentSession();
  if (!auth) redirect("/login");
  if (!hasPermission(auth.admin.role, "settings.view")) {
    redirect("/dashboard");
  }

  return <SettingsClient />;
}
