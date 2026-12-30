import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth.js";
import { getAppSettings } from "@/lib/settings.js";
import DashboardShell from "@/components/DashboardShell.jsx";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }) {
  const auth = await getCurrentSession();
  if (!auth) {
    redirect("/login");
  }

  let appearance = "light";
  try {
    const settings = await getAppSettings();
    appearance = settings?.appearance || "light";
  } catch {
    appearance = "light";
  }

  return (
    <DashboardShell admin={auth.admin} appearance={appearance}>
      {children}
    </DashboardShell>
  );
}
