import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Conversation from "@/models/Conversation.js";
import ConversationMessage from "@/models/ConversationMessage.js";
import Lead from "@/models/Lead.js";
import { requireApiAuth } from "@/lib/auth.js";
import { parsePositiveInt } from "@/lib/validation.js";

export async function GET(request, context) {
  const { error } = await requireApiAuth("conversations.view");
  if (error) return error;

  const { chatId: rawChatId } = await context.params;
  let chatId = "";
  try {
    chatId = decodeURIComponent(String(rawChatId || "")).trim();
  } catch {
    return NextResponse.json({ error: "Invalid chat ID." }, { status: 400 });
  }
  if (!chatId || chatId.length > 120) {
    return NextResponse.json({ error: "Invalid chat ID." }, { status: 400 });
  }

  const url = new URL(request.url);
  const limit = parsePositiveInt(url.searchParams.get("limit"), 40, 100);
  const before = url.searchParams.get("before");

  try {
    await connectDB();

    const conversation = await Conversation.findOne({ chatId })
      .select("chatId username firstName lastName createdAt updatedAt lastActivityAt lastMessagePreview messageCount contextClearedAt isDemo")
      .lean();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    const messageFilter = { chatId };
    if (before) {
      const beforeDate = new Date(before);
      if (!Number.isNaN(beforeDate.getTime())) {
        messageFilter.timestamp = { $lt: beforeDate };
      }
    }

    const [recentBatch, totalArchiveCount, relatedLeads] = await Promise.all([
      ConversationMessage.find(messageFilter)
        .sort({ timestamp: -1, _id: -1 })
        .limit(limit + 1)
        .select("role content timestamp telegramMessageId isDemo")
        .lean(),
      ConversationMessage.countDocuments({ chatId }),
      Lead.find({ chatId })
        .sort({ createdAt: -1 })
        .select("businessName service status createdAt updatedAt")
        .lean(),
    ]);

    const hasMore = recentBatch.length > limit;
    const sliced = hasMore ? recentBatch.slice(0, limit) : recentBatch;
    const messages = sliced.reverse().map((m) => ({
      id: String(m._id),
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
      isDemo: Boolean(m.isDemo),
    }));

    const servicesDiscussed = Array.from(
      new Set(relatedLeads.map((l) => l.service).filter(Boolean))
    );

    return NextResponse.json({
      conversation: {
        id: String(conversation._id),
        chatId: conversation.chatId,
        username: conversation.username || "",
        firstName: conversation.firstName || "",
        lastName: conversation.lastName || "",
        createdAt: conversation.createdAt,
        lastActivityAt: conversation.lastActivityAt || conversation.updatedAt,
        lastMessagePreview: conversation.lastMessagePreview || "",
        messageCount: totalArchiveCount,
        contextClearedAt: conversation.contextClearedAt || null,
        isDemo: Boolean(conversation.isDemo),
      },
      messages,
      hasMore,
      nextBefore: hasMore && messages.length > 0 ? messages[0].timestamp : null,
      relatedLeads: relatedLeads.map((l) => ({
        id: String(l._id),
        businessName: l.businessName || "",
        service: l.service,
        status: l.status,
        createdAt: l.createdAt,
      })),
      servicesDiscussed,
    });
  } catch (err) {
    console.error("Conversation detail error:", err.message);
    return NextResponse.json(
      { error: "Unable to load conversation archive." },
      { status: 500 }
    );
  }
}
