import {
  generateAIResponse,
  extractLeadDetails,
} from "./ai.js";
import { saveLead } from "./lead.js";
import { getBusinessResponse } from "./response.js";
import { connectDB } from "./mongodb.js";
import {
  AI_CONTEXT_LIMIT,
  getAIContextHistory,
  appendConversationTurn,
  clearConversationContext,
} from "./conversations.js";
import { logActivity } from "./activity.js";
import {
  getAppSettings,
  updateBotTelemetry,
  incrementBotFailureCount,
} from "./settings.js";
import {
  sendTelegramMessage,
  sendTelegramChatAction,
} from "./telegram-api.js";
import TelegramUpdate from "../models/TelegramUpdate.js";

const WELCOME_MESSAGE =
  "Hello! 👋 Welcome to Gadaa Digital Solutions.\n\n" +
  "I'm your AI customer support assistant. Ask me about our services, pricing, or how to contact us.";

const HELP_MESSAGE =
  "I can help you with:\n\n" +
  "• Website Development\n" +
  "• AI Chatbots\n" +
  "• Digital Marketing\n" +
  "• SEO and Google Business Profile\n" +
  "• Pricing and Contact Information\n\n" +
  "Use /clear to start a fresh AI conversation context.\n\n" +
  "Feel free to ask me any question!";

function safeErrorText(error) {
  return String(error?.message || "Unknown error")
    .replace(/bot\d+:[A-Za-z0-9_-]+/g, "bot[REDACTED]")
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, "mongodb[REDACTED]")
    .slice(0, 240);
}

export function extractCustomerProfile(message) {
  const from = message?.from || {};
  const chat = message?.chat || {};
  return {
    username: from.username || chat.username || "",
    firstName: from.first_name || chat.first_name || "",
    lastName: from.last_name || chat.last_name || "",
  };
}

/**
 * Parse a leading Telegram bot command (e.g. "/start", "/help@BotName", "/start ref").
 * Returns the lowercase command name without slash, or null for normal text.
 */
export function parseBotCommand(text) {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed.startsWith("/")) return null;

  const match = trimmed.match(/^\/([a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?(?:\s|$)/);
  return match ? match[1].toLowerCase() : null;
}

/**
 * Claim a Telegram update_id in MongoDB so duplicate webhook deliveries
 * are ignored before calling Groq AI or replying twice.
 */
export async function claimTelegramUpdate(update) {
  const rawId = update?.update_id;
  if (rawId === undefined || rawId === null) {
    return { claimed: true, duplicate: false, persisted: false };
  }

  const updateId = String(rawId);
  const message = update?.message || update?.edited_message || null;
  const chatId = message?.chat?.id !== undefined ? String(message.chat.id) : "";
  const updateType = update?.message
    ? "message"
    : update?.edited_message
      ? "edited_message"
      : update?.callback_query
        ? "callback_query"
        : "other";

  try {
    await connectDB();
    await TelegramUpdate.create({
      updateId,
      chatId,
      updateType,
      receivedAt: new Date(),
    });
    return { claimed: true, duplicate: false, persisted: true };
  } catch (error) {
    if (error?.code === 11000) {
      return { claimed: false, duplicate: true, persisted: true };
    }
    console.warn("Update deduplication skipped:", error.message);
    return { claimed: true, duplicate: false, persisted: false };
  }
}

export async function notifyAdminAboutLead(lead, sendMessage = sendTelegramMessage) {
  const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;

  if (!adminChatId) {
    console.warn("ADMIN_TELEGRAM_CHAT_ID is missing.");
    return false;
  }

  try {
    const settings = await getAppSettings();
    if (settings?.notifications?.newLeadTelegram === false) {
      return false;
    }
  } catch {
    // Proceed with default notification behavior if settings read fails
  }

  const notification = [
    "🚨 NEW CUSTOMER LEAD",
    "Gadaa Digital Solutions",
    "",
    `Service: ${lead.service}`,
    `Business: ${lead.businessName || "Not provided"}`,
    `Customer: ${lead.customerName || "Not provided"}`,
    `Contact: ${lead.contact || "Not provided"}`,
    "",
    "Project requirements:",
    lead.requirements || "Not provided",
    "",
    `Telegram Chat ID: ${lead.chatId}`,
    `Lead ID: ${lead._id}`,
  ].join("\n");

  await sendMessage(adminChatId, notification);
  return true;
}

export async function notifyAdminAboutLeadUpdate(
  lead,
  updatedFields,
  sendMessage = sendTelegramMessage
) {
  const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;

  if (!adminChatId || !Array.isArray(updatedFields) || updatedFields.length === 0) {
    return false;
  }

  try {
    const settings = await getAppSettings();
    if (settings?.notifications?.leadUpdateTelegram === false) {
      return false;
    }
  } catch {
    // Proceed with default notification behavior if settings read fails
  }

  const fieldLabels = {
    businessName: "Business",
    customerName: "Customer",
    contact: "Contact",
    requirements: "Project requirements",
  };

  const changes = updatedFields.map(({ field, value }) => {
    const label = fieldLabels[field] || field;
    return `${label}: ${value}`;
  });

  const notification = [
    "📝 CUSTOMER LEAD UPDATED",
    "Gadaa Digital Solutions",
    "",
    `Service: ${lead.service}`,
    "",
    "New information:",
    ...changes,
    "",
    `Telegram Chat ID: ${lead.chatId}`,
    `Lead ID: ${lead._id}`,
  ].join("\n");

  await sendMessage(adminChatId, notification);
  return true;
}

/**
 * Process a single incoming Telegram Update object (commands or text messages).
 * Shared by Cloudflare Workers webhook route and local long-polling script.
 */
export async function processTelegramUpdate(
  update,
  {
    mode = "webhook",
    sendMessage = sendTelegramMessage,
    sendChatAction = sendTelegramChatAction,
  } = {}
) {
  const message = update?.message;
  if (!message || !message.chat || message.chat.id === undefined) {
    return { handled: false, reason: "unsupported_update" };
  }

  if (typeof message.text !== "string" || !message.text.trim()) {
    return { handled: false, reason: "non_text_message" };
  }

  const text = message.text;
  const chatId = String(message.chat.id);
  const telegramUpdateId = update.update_id ?? null;
  const telegramMessageId = message.message_id ?? null;
  const profile = extractCustomerProfile(message);
  const command = parseBotCommand(text);

  // Record incoming Telegram update telemetry (best-effort)
  await updateBotTelemetry({
    mode,
    lastTelegramUpdateAt: new Date(),
    lastTelegramError: "",
  });

  // ----------------------------------------------
  // Commands: /start, /help, /myid, /clear
  // ----------------------------------------------

  if (command === "start") {
    await sendMessage(chatId, WELCOME_MESSAGE);
    await updateBotTelemetry({
      mode,
      lastProcessedUpdateAt: new Date(),
      lastProcessedError: "",
    });
    return { handled: true, command: "start" };
  }

  if (command === "help") {
    await sendMessage(chatId, HELP_MESSAGE);
    await updateBotTelemetry({
      mode,
      lastProcessedUpdateAt: new Date(),
      lastProcessedError: "",
    });
    return { handled: true, command: "help" };
  }

  if (command === "myid") {
    await sendMessage(chatId, `Your Telegram Chat ID: ${chatId}`);
    await updateBotTelemetry({
      mode,
      lastProcessedUpdateAt: new Date(),
      lastProcessedError: "",
    });
    return { handled: true, command: "myid" };
  }

  if (command === "clear") {
    try {
      await clearConversationContext(chatId);
      await sendMessage(
        chatId,
        "Your active conversation context has been cleared. 🧹\n\n" +
          "Let's start fresh! How can I help you?"
      );
      await updateBotTelemetry({
        mode,
        lastProcessedUpdateAt: new Date(),
        lastProcessedError: "",
      });
      return { handled: true, command: "clear" };
    } catch (error) {
      console.error("Clear conversation context error:", safeErrorText(error));
      await incrementBotFailureCount(safeErrorText(error));
      await sendMessage(
        chatId,
        "Sorry, I couldn't clear your conversation right now. Please try again."
      );
      return { handled: true, command: "clear", error: "clear_failed" };
    }
  }

  // Ignore unknown slash commands rather than sending them to Groq AI
  if (command) {
    return { handled: false, reason: "unknown_command", command };
  }

  // ----------------------------------------------
  // Ordinary customer text message
  // ----------------------------------------------

  let history = [];
  let response;
  let aiResponseGenerated = false;

  // A. Typing indicator
  try {
    await sendChatAction(chatId, "typing");
  } catch (error) {
    console.warn("Typing indicator failed:", error.message);
  }

  // B. Retrieve AI context (latest 12 messages after contextClearedAt)
  try {
    history = await getAIContextHistory(chatId, AI_CONTEXT_LIMIT);
  } catch (error) {
    console.error("Conversation history retrieval failed:", error.message);
    history = [];
  }

  // C. Generate AI response (with business fallback)
  try {
    response = await generateAIResponse(text, history);
    aiResponseGenerated = true;
    await updateBotTelemetry({
      lastGroqSuccessAt: new Date(),
      lastGroqError: "",
    });
  } catch (error) {
    console.error("AI response generation failed:", error.message);
    await updateBotTelemetry({
      lastGroqError: String(error.message || "AI failure").slice(0, 240),
    });

    await logActivity({
      action: "system.service_failed",
      entityType: "system",
      entityId: "groq",
      description: "Groq AI failed to generate a response; business fallback used.",
    });

    response =
      getBusinessResponse(text) ||
      "Sorry, I'm having trouble processing your request right now. Please try again shortly.";
  }

  // D. Reply to customer
  try {
    await sendMessage(chatId, response);
  } catch (error) {
    console.error("Telegram reply failed:", safeErrorText(error));
    await incrementBotFailureCount(safeErrorText(error));
  }

  // E. Archive conversation turn independently
  try {
    const saved = await appendConversationTurn({
      chatId,
      userMessage: text,
      assistantMessage: response,
      profile,
      telegramUpdateId,
      telegramMessageId,
    });

    await updateBotTelemetry({
      mode,
      lastProcessedUpdateAt: new Date(),
      lastProcessedError: "",
    });

    if (!saved?.duplicated && history.length === 0) {
      const displayName =
        [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
        (profile.username ? `@${profile.username}` : `Chat ${chatId}`);

      await logActivity({
        action: "conversation.received",
        entityType: "conversation",
        entityId: chatId,
        description: `New conversation received — ${displayName}`,
        metadata: { chatId },
      });
    }
  } catch (error) {
    console.error("Conversation archiving failed:", error.message);
    await incrementBotFailureCount(error.message);
  }

  // F. Extract and save potential leads (only when Groq succeeded)
  if (!aiResponseGenerated) {
    return { handled: true, aiResponseGenerated: false, fallbackUsed: true };
  }

  let leadAction = null;

  try {
    const leadDetails = await extractLeadDetails(text, history);

    if (leadDetails) {
      const { lead, created, updatedFields } = await saveLead({
        chatId,
        ...leadDetails,
      });

      leadAction = created ? "created" : updatedFields.length > 0 ? "updated" : "unchanged";
      const leadLabel = lead.businessName || lead.service;

      if (created) {
        await logActivity({
          action: "lead.created",
          entityType: "lead",
          entityId: String(lead._id),
          description: `New lead created — ${leadLabel}`,
          metadata: { service: lead.service, chatId },
        });
      } else if (updatedFields.length > 0) {
        await logActivity({
          action: "lead.updated",
          entityType: "lead",
          entityId: String(lead._id),
          description: `Lead updated — ${leadLabel}`,
          metadata: {
            service: lead.service,
            fields: updatedFields.map((item) => item.field),
          },
        });
      }

      // G. Notify administrator
      try {
        if (created) {
          await notifyAdminAboutLead(lead, sendMessage);
        } else if (updatedFields.length > 0) {
          await notifyAdminAboutLeadUpdate(lead, updatedFields, sendMessage);
        }
      } catch (notificationError) {
        console.error("Admin notification failed:", notificationError.message);
      }
    }
  } catch (error) {
    console.error("Lead collection error:", error.message);
    await incrementBotFailureCount(error.message);
  }

  return {
    handled: true,
    aiResponseGenerated: true,
    leadAction,
  };
}
