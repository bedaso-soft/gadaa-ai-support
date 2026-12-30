import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth.js";
import { getSystemHealth } from "@/lib/health.js";
import { logActivity } from "@/lib/activity.js";

export async function GET(request) {
  const { auth, error } = await requireApiAuth("system.view");
  if (error) return error;

  const url = new URL(request.url);
  const forceRefresh = url.searchParams.get("refresh") === "1";

  try {
    const health = await getSystemHealth({ forceRefresh });

    if (forceRefresh) {
      await logActivity({
        actorAdminId: auth.admin.id,
        actorName: auth.admin.name,
        action: "system.health_check",
        entityType: "system",
        entityId: "health",
        description: `${auth.admin.name} refreshed system health checks (${health.overall})`,
        metadata: { overall: health.overall },
      });
    }

    return NextResponse.json(health);
  } catch (err) {
    console.error("System status error:", err.message);
    return NextResponse.json(
      { error: "Unable to check system status." },
      { status: 500 }
    );
  }
}
