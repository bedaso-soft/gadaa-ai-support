import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Lead from "@/models/Lead.js";
import Conversation from "@/models/Conversation.js";
import ActivityLog from "@/models/ActivityLog.js";
import { requireApiAuth } from "@/lib/auth.js";
import { getSystemHealth } from "@/lib/health.js";

function buildDateSeries(days, leadRows) {
  const buckets = [];
  const map = new Map();
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(d);

    const point = { date: key, label, total: 0, closed: 0 };
    buckets.push(point);
    map.set(key, point);
  }

  for (const lead of leadRows) {
    if (!lead.createdAt) continue;
    const key = new Date(lead.createdAt).toISOString().slice(0, 10);
    const point = map.get(key);
    if (point) {
      point.total += 1;
      if (lead.status === "closed") {
        point.closed += 1;
      }
    }
  }

  return buckets;
}

export async function GET(request) {
  const { auth, error } = await requireApiAuth("dashboard.view");
  if (error) return error;

  const url = new URL(request.url);
  const rangeParam = Number.parseInt(url.searchParams.get("range") || "7", 10);
  const rangeDays = [7, 30, 90].includes(rangeParam) ? rangeParam : 7;

  try {
    await connectDB();

    const startDate = new Date();
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - (rangeDays - 1));

    const [
      statusCounts,
      totalConversations,
      chartLeads,
      recentLeads,
      recentActivities,
      health,
    ] = await Promise.all([
      Lead.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Conversation.countDocuments(),
      Lead.find({ createdAt: { $gte: startDate } })
        .select("createdAt status")
        .lean(),
      Lead.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select("businessName service status chatId customerName createdAt isDemo")
        .lean(),
      ActivityLog.find()
        .sort({ timestamp: -1 })
        .limit(8)
        .select("action entityType entityId description actorName timestamp isDemo")
        .lean(),
      getSystemHealth({ forceRefresh: false }),
    ]);

    const counts = {
      total: 0,
      new: 0,
      contacted: 0,
      closed: 0,
      conversations: totalConversations,
    };

    for (const row of statusCounts) {
      if (row._id === "new") counts.new = row.count;
      if (row._id === "contacted") counts.contacted = row.count;
      if (row._id === "closed") counts.closed = row.count;
      counts.total += row.count;
    }

    const chart = buildDateSeries(rangeDays, chartLeads);
    const chartSummary = {
      rangeDays,
      leadsInRange: chartLeads.length,
      closedInRange: chartLeads.filter((l) => l.status === "closed").length,
    };

    return NextResponse.json({
      admin: auth.admin,
      counts,
      chart,
      chartSummary,
      recentLeads: recentLeads.map((l) => ({
        ...l,
        id: String(l._id),
      })),
      recentActivities: recentActivities.map((a) => ({
        ...a,
        id: String(a._id),
      })),
      health,
    });
  } catch (err) {
    console.error("Dashboard overview error:", err.message);
    return NextResponse.json(
      { error: "Unable to load dashboard overview data." },
      { status: 500 }
    );
  }
}
