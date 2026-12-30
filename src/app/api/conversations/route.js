import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Conversation from "@/models/Conversation.js";
import Lead from "@/models/Lead.js";
import { requireApiAuth } from "@/lib/auth.js";
import { escapeRegex, parsePositiveInt } from "@/lib/validation.js";

export async function GET(request) {
  const { error } = await requireApiAuth("conversations.view");
  if (error) return error;

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") || "").trim();
  const dateFilter = (url.searchParams.get("date") || "all").trim();
  const page = parsePositiveInt(url.searchParams.get("page"), 1, 10000);
  const limit = parsePositiveInt(url.searchParams.get("limit"), 20, 50);

  const filter = {};

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { chatId: regex },
      { username: regex },
      { firstName: regex },
      { lastName: regex },
    ];
  }

  const now = new Date();
  if (dateFilter === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    filter.lastActivityAt = { $gte: start };
  } else if (dateFilter === "7d") {
    filter.lastActivityAt = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
  } else if (dateFilter === "30d") {
    filter.lastActivityAt = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
  }

  try {
    await connectDB();

    const [items, total] = await Promise.all([
      Conversation.find(filter)
        .sort({ lastActivityAt: -1, updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("chatId username firstName lastName lastActivityAt lastMessagePreview messageCount contextClearedAt createdAt isDemo")
        .lean(),
      Conversation.countDocuments(filter),
    ]);

    const chatIds = items.map((item) => item.chatId);
    const relatedLeads = chatIds.length
      ? await Lead.find({ chatId: { $in: chatIds } })
          .select("chatId businessName service status")
          .lean()
      : [];

    const leadsByChat = new Map();
    for (const lead of relatedLeads) {
      if (!leadsByChat.has(lead.chatId)) leadsByChat.set(lead.chatId, []);
      leadsByChat.get(lead.chatId).push({
        id: String(lead._id),
        businessName: lead.businessName || "",
        service: lead.service,
        status: lead.status,
      });
    }

    return NextResponse.json({
      items: items.map((conv) => ({
        id: String(conv._id),
        chatId: conv.chatId,
        username: conv.username || "",
        firstName: conv.firstName || "",
        lastName: conv.lastName || "",
        lastActivityAt: conv.lastActivityAt || conv.createdAt,
        lastMessagePreview: conv.lastMessagePreview || "",
        messageCount: conv.messageCount || 0,
        contextClearedAt: conv.contextClearedAt || null,
        createdAt: conv.createdAt,
        isDemo: Boolean(conv.isDemo),
        leads: leadsByChat.get(conv.chatId) || [],
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    console.error("Conversations list error:", err.message);
    return NextResponse.json(
      { error: "Unable to load conversations." },
      { status: 500 }
    );
  }
}
