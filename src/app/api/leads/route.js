import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Lead, { LEAD_SERVICES, LEAD_STATUSES } from "@/models/Lead.js";
import { requireApiAuth } from "@/lib/auth.js";
import { escapeRegex, parsePositiveInt } from "@/lib/validation.js";

export async function GET(request) {
  const { error } = await requireApiAuth("leads.view");
  if (error) return error;

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") || "").trim();
  const status = (url.searchParams.get("status") || "").trim();
  const service = (url.searchParams.get("service") || "").trim();
  const dateFilter = (url.searchParams.get("date") || "").trim();
  const fromDate = (url.searchParams.get("from") || "").trim();
  const toDate = (url.searchParams.get("to") || "").trim();
  const sort = (url.searchParams.get("sort") || "newest").trim();
  const page = parsePositiveInt(url.searchParams.get("page"), 1, 10000);
  const limit = parsePositiveInt(url.searchParams.get("limit"), 10, 50);

  const filter = {};

  if (LEAD_STATUSES.includes(status)) {
    filter.status = status;
  }

  if (LEAD_SERVICES.includes(service)) {
    filter.service = service;
  }

  if (search) {
    const safe = escapeRegex(search);
    const regex = new RegExp(safe, "i");
    filter.$or = [
      { businessName: regex },
      { customerName: regex },
      { chatId: regex },
      { service: regex },
      { requirements: regex },
    ];
  }

  const now = new Date();
  if (dateFilter === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    filter.createdAt = { $gte: start };
  } else if (dateFilter === "7d") {
    filter.createdAt = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
  } else if (dateFilter === "30d") {
    filter.createdAt = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
  } else if (dateFilter === "custom" && (fromDate || toDate)) {
    const range = {};
    if (fromDate) {
      const start = new Date(fromDate);
      if (!Number.isNaN(start.getTime())) range.$gte = start;
    }
    if (toDate) {
      const end = new Date(toDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        range.$lte = end;
      }
    }
    if (Object.keys(range).length > 0) filter.createdAt = range;
  }

  let sortObj = { createdAt: -1 };
  if (sort === "oldest") sortObj = { createdAt: 1 };
  if (sort === "updated") sortObj = { updatedAt: -1 };

  try {
    await connectDB();

    const [items, total, tabCounts] = await Promise.all([
      Lead.find(filter)
        .sort(sortObj)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Lead.countDocuments(filter),
      Lead.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    const counts = { all: 0, new: 0, contacted: 0, closed: 0 };
    for (const row of tabCounts) {
      if (row._id in counts) counts[row._id] = row.count;
      counts.all += row.count;
    }

    return NextResponse.json({
      items: items.map((lead) => ({
        ...lead,
        id: String(lead._id),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      counts,
    });
  } catch (err) {
    console.error("Leads list error:", err.message);
    return NextResponse.json(
      { error: "Unable to load leads right now." },
      { status: 500 }
    );
  }
}
