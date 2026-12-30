import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth.js";
import { hasPermission } from "@/lib/permissions.js";
import AdminsClient from "@/components/AdminsClient.jsx";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Management — Gadaa AI Support",
};

export default async function AdminsPage() {
  const auth = await getCurrentSession();
  if (!auth) redirect("/login");
  if (!hasPermission(auth.admin.role, "admins.manage")) {
    redirect("/dashboard");
  }

  return <AdminsClient currentAdminId={auth.admin.id} />;
}
