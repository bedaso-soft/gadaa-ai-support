import dotenv from "dotenv";

// Load .env.local first (matching Next.js convention), then fallback to .env
dotenv.config({ path: ".env.local" });
dotenv.config();

import { Telegraf } from "telegraf";

import {
  generateAIResponse,
  extractLeadDetails,
} from "../src/lib/ai.js";

import { saveLead } from "../src/lib/lead.js";
import { getBusinessResponse } from "../src/lib/response.js";
import { connectDB } from "../src/lib/mongodb.js";
import {
  AI_CONTEXT_LIMIT,
  getAIContextHistory,
  appendConversationTurn,
  clearConversationContext,
} from "../src/lib/conversations.js";
import { logActivity } from "../src/lib/activity.js";
import {
  getAppSettings,
  updateBotTelemetry,
  incrementBotFailureCount,
} from "../src/lib/settings.js";


// ==================================================
// 1. BOT CONFIGURATION
// ==================================================

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing.");
}

const bot = new Telegraf(token);

// Process messages in order for each Telegram customer.
const chatQueues = new Map();

function enqueueChatTask(chatId, task) {
  const previousTask =
    chatQueues.get(chatId) || Promise.resolve();

  const currentTask = previousTask
    .catch(() => {})
    .then(task);

  chatQueues.set(chatId, currentTask);

  return currentTask.finally(() => {
    if (chatQueues.get(chatId) === currentTask) {
      chatQueues.delete(chatId);
    }
  });
}

function extractCustomerProfile(ctx) {
  const from = ctx.from || {};
  const chat = ctx.chat || {};
  return {
    username: from.username || chat.username || "",
    firstName: from.first_name || chat.first_name || "",
    lastName: from.last_name || chat.last_name || "",
  };
}


// ==================================================
// 2. ADMIN NOTIFICATIONS
// ==================================================

async function notifyAdminAboutLead(lead) {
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

  await bot.telegram.sendMessage(adminChatId, notification);

  return true;
}


async function notifyAdminAboutLeadUpdate(lead, updatedFields) {
  const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;

  if (!adminChatId || updatedFields.length === 0) {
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

  await bot.telegram.sendMessage(adminChatId, notification);

  return true;
}


// ==================================================
// 3. CONVERSATION MEMORY (ARCHIVE + 12-MSG AI CONTEXT)
// ==================================================

async function getConversationHistory(chatId) {
  return await getAIContextHistory(chatId, AI_CONTEXT_LIMIT);
}


async function saveConversation(chatId, userMessage, assistantMessage, ctx) {
  const profile = extractCustomerProfile(ctx);
  const telegramUpdateId = ctx.update?.update_id ?? null;
  const telegramMessageId = ctx.message?.message_id ?? null;

  return await appendConversationTurn({
    chatId,
    userMessage,
    assistantMessage,
    profile,
    telegramUpdateId,
    telegramMessageId,
  });
}


// ==================================================
// 4. TELEGRAM COMMANDS
// ==================================================

// Welcome command
bot.start(async (ctx) => {
  updateBotTelemetry({ lastTelegramUpdateAt: new Date() });
  await ctx.reply(
    "Hello! 👋 Welcome to Gadaa Digital Solutions.\n\n" +
    "I'm your AI customer support assistant. Ask me about our services, pricing, or how to contact us."
  );
});


// Help command
bot.help(async (ctx) => {
  updateBotTelemetry({ lastTelegramUpdateAt: new Date() });
  await ctx.reply(
    "I can help you with:\n\n" +
    "• Website Development\n" +
    "• AI Chatbots\n" +
    "• Digital Marketing\n" +
    "• SEO and Google Business Profile\n" +
    "• Pricing and Contact Information\n\n" +
    "Use /clear to start a fresh AI conversation context.\n\n" +
    "Feel free to ask me any question!"
  );
});


// Display Telegram chat ID
bot.command("myid", async (ctx) => {
  updateBotTelemetry({ lastTelegramUpdateAt: new Date() });
  await ctx.reply(`Your Telegram Chat ID: ${ctx.chat.id}`);
});


// Clear active AI context WITHOUT deleting archived conversation history
bot.command("clear", async (ctx) => {
  const chatId = String(ctx.chat.id);
  updateBotTelemetry({ lastTelegramUpdateAt: new Date() });

  try {
    await enqueueChatTask(chatId, async () => {
      await clearConversationContext(chatId);

      await ctx.reply(
        "Your active conversation context has been cleared. 🧹\n\n" +
        "Let's start fresh! How can I help you?"
      );
    });

  } catch (error) {
    console.error("Clear conversation context error:", error.message);
    incrementBotFailureCount(error.message);

    await ctx.reply(
      "Sorry, I couldn't clear your conversation right now. Please try again."
    );
  }
});


// ==================================================
// 5. CUSTOMER MESSAGE HANDLER
// ==================================================

async function handleTextMessage(ctx) {
  const message = ctx.message.text;
  const chatId = String(ctx.chat.id);

  let history = [];
  let response;
  let aiResponseGenerated = false;

  updateBotTelemetry({
    mode: "polling",
    lastTelegramUpdateAt: new Date(),
  });

  // ----------------------------------------------
  // A. Typing indicator
  // ----------------------------------------------

  try {
    await ctx.sendChatAction("typing");
  } catch (error) {
    console.warn("Typing indicator failed:", error.message);
  }


  // ----------------------------------------------
  // B. Retrieve AI context (latest 12 messages after contextClearedAt)
  // ----------------------------------------------

  try {
    history = await getConversationHistory(chatId);
  } catch (error) {
    console.error(
      "Conversation history retrieval failed:",
      error.message
    );
    history = [];
  }


  // ----------------------------------------------
  // C. Generate AI response
  // ----------------------------------------------

  try {
    response = await generateAIResponse(message, history);
    aiResponseGenerated = true;
    updateBotTelemetry({
      lastGroqSuccessAt: new Date(),
      lastGroqError: "",
    });
  } catch (error) {
    console.error("AI response generation failed:", error.message);
    updateBotTelemetry({
      lastGroqError: error.message.slice(0, 240),
    });

    logActivity({
      action: "system.service_failed",
      entityType: "system",
      entityId: "groq",
      description: "Groq AI failed to generate a response; business fallback used.",
    });

    response =
      getBusinessResponse(message) ||
      "Sorry, I'm having trouble processing your request right now. Please try again shortly.";
  }


  // ----------------------------------------------
  // D. Reply to customer
  // ----------------------------------------------

  try {
    await ctx.reply(response);
  } catch (error) {
    console.error("Telegram reply failed:", error.message);
    incrementBotFailureCount(error.message);
  }


  // ----------------------------------------------
  // E. Archive conversation turn independently
  // ----------------------------------------------

  try {
    const saved = await saveConversation(chatId, message, response, ctx);
    updateBotTelemetry({
      lastProcessedUpdateAt: new Date(),
      lastProcessedError: "",
    });

    if (!saved?.duplicated && history.length === 0) {
      const profile = extractCustomerProfile(ctx);
      const displayName =
        [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
        (profile.username ? `@${profile.username}` : `Chat ${chatId}`);

      logActivity({
        action: "conversation.received",
        entityType: "conversation",
        entityId: chatId,
        description: `New conversation received — ${displayName}`,
        metadata: { chatId },
      });
    }

    console.log("Conversation archived successfully.");
  } catch (error) {
    console.error(
      "Conversation archiving failed:",
      error.message
    );
    incrementBotFailureCount(error.message);
  }


  // ----------------------------------------------
  // F. Extract and save potential leads
  // ----------------------------------------------

  if (!aiResponseGenerated) {
    return;
  }

  try {
    const leadDetails = await extractLeadDetails(
      message,
      history
    );

    if (!leadDetails) {
      return;
    }

    const {
      lead,
      created,
      updatedFields,
    } = await saveLead({
      chatId,
      ...leadDetails,
    });

    console.log(
      `Lead ${created ? "created" : "updated"}: ${lead._id}`
    );

    const leadLabel = lead.businessName || lead.service;
    if (created) {
      logActivity({
        action: "lead.created",
        entityType: "lead",
        entityId: String(lead._id),
        description: `New lead created — ${leadLabel}`,
        metadata: { service: lead.service, chatId },
      });
    } else if (updatedFields.length > 0) {
      logActivity({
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

    // ------------------------------------------
    // G. Notify administrator
    // ------------------------------------------

    try {
      if (created) {
        const sent = await notifyAdminAboutLead(lead);
        if (sent) {
          console.log("New lead notification sent.");
        }
      } else if (updatedFields.length > 0) {
        const sent = await notifyAdminAboutLeadUpdate(
          lead,
          updatedFields
        );
        if (sent) {
          console.log("Lead update notification sent.");
        }
      }
    } catch (notificationError) {
      console.error(
        "Admin notification failed:",
        notificationError.message
      );
    }

  } catch (error) {
    console.error(
      "Lead collection error:",
      error.message
    );
    incrementBotFailureCount(error.message);
  }
}


// Queue incoming messages by Telegram customer.
bot.on("text", async (ctx) => {
  const chatId = String(ctx.chat.id);

  try {
    await enqueueChatTask(chatId, () =>
      handleTextMessage(ctx)
    );
  } catch (error) {
    console.error(
      "Message processing error:",
      error.message
    );
    incrementBotFailureCount(error.message);

    try {
      await ctx.reply(
        "Sorry, something went wrong. Please try again."
      );
    } catch (replyError) {
      console.error(
        "Error sending failure response:",
        replyError.message
      );
    }
  }
});


// ==================================================
// 6. START BOT
// ==================================================

async function startBot() {
  try {
    await connectDB();
    const botInfo = await bot.telegram.getMe();
    await updateBotTelemetry({
      mode: "polling",
      botName: botInfo.first_name || "",
      botUsername: botInfo.username ? `@${botInfo.username}` : "",
      lastTelegramCheckAt: new Date(),
      lastTelegramError: "",
      lastMongoCheckAt: new Date(),
      lastMongoError: "",
    });
    console.log(`Connected as ${botInfo.first_name} (@${botInfo.username})`);
  } catch (error) {
    console.warn("Startup telemetry warning:", error.message);
  }

  bot.launch();
  console.log("Gadaa AI Support is running...");
}

startBot();

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
