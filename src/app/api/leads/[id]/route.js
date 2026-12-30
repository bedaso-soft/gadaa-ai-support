import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb.js";
import Lead, { LEAD_STATUSES } from "@/models/Lead.js";
import Conversation from "@/models/Conversation.js";
import { requireApiAuth } from "@/lib/auth.js";
import { isValidObjectId } from "@/lib/validation.js";
import { logActivity } from "@/lib/activity.js";

export async function GET(_request, context) {
  const { error } = await requireApiAuth("leads.view");
  if (error) return error;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid lead ID." }, { status: 400 });
  }

  try {
    await connectDB();

    const lead = await Lead.findById(id).lean();
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    const conversation = await Conversation.findOne({ chatId: lead.chatId })
      .select("chatId username firstName lastName messageCount lastActivityAt")
      .lean();

    return NextResponse.json({
      lead: {
        ...lead,
        id: String(lead._id),
      },
      conversation: conversation
        ? {
            chatId: conversation.chatId,
            username: conversation.username || "",
            firstName: conversation.firstName || "",
            lastName: conversation.lastName || "",
            messageCount: conversation.messageCount || 0,
            lastActivityAt: conversation.lastActivityAt || null,
          }
        : null,
    });
  } catch (err) {
    console.error("Lead detail error:", err.message);
    return NextResponse.json(
      { error: "Unable to load lead details." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  const { auth, error } = await requireApiAuth("leads.update");
  if (error) return error;

  const { id } = await context.params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid lead ID." }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const nextStatus = typeof body?.status === "string" ? body.status.trim() : "";
  if (!LEAD_STATUSES.includes(nextStatus)) {
    return NextResponse.json(
      { error: "Status must be one of: new, contacted, closed." },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const existing = await Lead.findById(id).lean();
    if (!existing) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    if (existing.status === nextStatus) {
      return NextResponse.json({
        lead: { ...existing, id: String(existing._id) },
        unchanged: true,
      });
    }

    const updated = await Lead.findByIdAndUpdate(
      id,
      {
        $set: {
          status: nextStatus,
          lastUpdatedBy: auth.admin.id,
          lastUpdatedByName: auth.admin.name,
        },
      },
      { returnDocument: "after", runValidators: true }
    ).lean();

    const leadLabel = updated.businessName || updated.service;
    await logActivity({
      actorAdminId: auth.admin.id,
      actorName: auth.admin.name,
      action: "lead.status_changed",
      entityType: "lead",
      entityId: String(updated._id),
      description: `Lead status changed — ${leadLabel} (${existing.status} → ${nextStatus})`,
      metadata: {
        previousStatus: existing.status,
        newStatus: nextStatus,
        service: updated.service,
      },
      isDemo: Boolean(updated.isDemo),
    });

    return NextResponse.json({
      lead: { ...updated, id: String(updated._id) },
    });
  } catch (err) {
    console.error("Lead status update error:", err.message);
    return NextResponse.json(
      { error: "Unable to update lead status." },
      { status: 500 }
    );
  }
}
