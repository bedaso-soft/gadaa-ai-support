import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth.js";

export const dynamic = "force-dynamic";

export default async function Home() {
  const auth = await getCurrentSession();
  if (auth) {
    redirect("/dashboard");
  }
  redirect("/login");
}
