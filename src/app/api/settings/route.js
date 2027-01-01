import { NextResponse } from "next/server";
import business from "@/data/business.js";
import { getAppSettings } from "@/lib/settings.js";
import { getGoogleOAuthConfig, requireApiAuth } from "@/lib/auth.js";
import { hasPermission } from "@/lib/permissions.js";
import { sanitizeString } from "@/lib/validation.js";
import Settings from "@/models/Settings.js";
import { connectDB } from "@/lib/mongodb.js";
import { logActivity } from "@/lib/activity.js";
import { isEmailConfigured } from "@/lib/email.js";
import { AI_CONTEXT_LIMIT } from "@/lib/conversations.js";

const ALLOWED_DATE_FORMATS = ["MMM d, yyyy", "yyyy-MM-dd", "dd/MM/yyyy"];
const ALLOWED_APPEARANCES = ["light", "dark", "system"];

export async function GET() {
  const { auth, error } = await requireApiAuth("settings.view");
  if (error) return error;

  try {
    const doc = await getAppSettings();
    const google = getGoogleOAuthConfig();

    return NextResponse.json({
      canEdit: hasPermission(auth.admin.role, "settings.manage"),
      general: {
        organizationName: doc.organizationName || "Gadaa Digital Solutions",
        productName: doc.productName || "Gadaa AI Support",
        timezone: doc.timezone || "Africa/Addis_Ababa",
        dateFormat: doc.dateFormat || "MMM d, yyyy",
      },
      appearance: doc.appearance || "light",
      notifications: {
        newLeadTelegram: doc.notifications?.newLeadTelegram !== false,
        leadUpdateTelegram: doc.notifications?.leadUpdateTelegram !== false,
        adminChatConfigured: Boolean(process.env.ADMIN_TELEGRAM_CHAT_ID),
      },
      business,
      bot: {
        botName: doc.botTelemetry?.botName || "Gadaa AI Support",
        botUsername:
          doc.botTelemetry?.botUsername ||
          business.supportBot ||
          "@GadaaDigitalSupportBot",
        groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
        aiContextWindow: AI_CONTEXT_LIMIT,
        deploymentMode: doc.botTelemetry?.mode === "webhook" ? "Webhook" : "Long Polling",
        telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
        groqConfigured: Boolean(process.env.GROQ_API_KEY),
      },
      security: {
        googleSignInConfigured: google.configured,
        emailDeliveryConfigured: isEmailConfigured(),
        passwordAuthEnabled: true,
        sessionCookiePolicy: "HTTP-only, SameSite=Lax, hashed tokens stored in MongoDB",
        publicRegistration: false,
      },
    });
  } catch (err) {
    console.error("Settings GET error:", err.message);
    return NextResponse.json(
      { error: "Unable to load settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  const { auth, error } = await requireApiAuth("settings.manage");
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const update = { updatedBy: auth.admin.id };

  if (body.organizationName !== undefined) {
    const val = sanitizeString(body.organizationName, 120);
    if (!val) {
      return NextResponse.json({ error: "Organization name cannot be empty." }, { status: 400 });
    }
    update.organizationName = val;
  }

  if (body.productName !== undefined) {
    const val = sanitizeString(body.productName, 120);
    if (!val) {
      return NextResponse.json({ error: "Product name cannot be empty." }, { status: 400 });
    }
    update.productName = val;
  }

  if (body.timezone !== undefined) {
    const val = sanitizeString(body.timezone, 80);
    if (val) update.timezone = val;
  }

  if (body.dateFormat !== undefined) {
    if (!ALLOWED_DATE_FORMATS.includes(body.dateFormat)) {
      return NextResponse.json({ error: "Unsupported date format." }, { status: 400 });
    }
    update.dateFormat = body.dateFormat;
  }

  if (body.appearance !== undefined) {
    if (!ALLOWED_APPEARANCES.includes(body.appearance)) {
      return NextResponse.json({ error: "Unsupported appearance value." }, { status: 400 });
    }
    update.appearance = body.appearance;
  }

  if (body.notifications && typeof body.notifications === "object") {
    if (typeof body.notifications.newLeadTelegram === "boolean") {
      update["notifications.newLeadTelegram"] = body.notifications.newLeadTelegram;
    }
    if (typeof body.notifications.leadUpdateTelegram === "boolean") {
      update["notifications.leadUpdateTelegram"] = body.notifications.leadUpdateTelegram;
    }
  }

  try {
    await connectDB();
    await Settings.findOneAndUpdate(
      { key: "default" },
      { $set: update },
      { upsert: true, returnDocument: "after", runValidators: true }
    );

    await logActivity({
      actorAdminId: auth.admin.id,
      actorName: auth.admin.name,
      action: "settings.updated",
      entityType: "settings",
      entityId: "default",
      description: `${auth.admin.name} updated application settings`,
      metadata: { fields: Object.keys(update).filter((k) => k !== "updatedBy") },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Settings PATCH error:", err.message);
    return NextResponse.json(
      { error: "Unable to save settings." },
      { status: 500 }
    );
  }
}
