
import "dotenv/config";

import { Telegraf } from "telegraf";

import {
  generateAIResponse,
  extractLeadDetails,
} from "../src/lib/ai.js";

import { saveLead } from "../src/lib/lead.js";
import { getBusinessResponse } from "../src/lib/response.js";
import { connectDB } from "../src/lib/mongodb.js";
import Conversation from "../src/models/Conversation.js";


// ==================================================
// 1. BOT CONFIGURATION
// ==================================================

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing.");
}

const bot = new Telegraf(token);

const MAX_MESSAGES = 12;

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
    // Remove completed queues without deleting newer tasks.
    if (chatQueues.get(chatId) === currentTask) {
      chatQueues.delete(chatId);
    }
  });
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
// 3. CONVERSATION MEMORY
// ==================================================

async function getConversationHistory(chatId) {
  await connectDB();

  const conversation = await Conversation.findOne({
    chatId,
  }).lean();

  return (conversation?.messages || [])
    .slice(-MAX_MESSAGES)
    .map(({ role, content }) => ({
      role,
      content,
    }));
}


async function saveConversation(chatId, userMessage, assistantMessage) {
  await connectDB();

  await Conversation.updateOne(
    { chatId },
    {
      $push: {
        messages: {
          $each: [
            {
              role: "user",
              content: userMessage,
            },
            {
              role: "assistant",
              content: assistantMessage,
            },
          ],
          $slice: -MAX_MESSAGES,
        },
      },
    },
    { upsert: true }
  );
}


// ==================================================
// 4. TELEGRAM COMMANDS
// ==================================================

// Welcome command
bot.start(async (ctx) => {
  await ctx.reply(
    "Hello! 👋 Welcome to Gadaa Digital Solutions.\n\n" +
    "I'm your AI customer support assistant. Ask me about our services, pricing, or how to contact us."
  );
});


// Help command
bot.help(async (ctx) => {
  await ctx.reply(
    "I can help you with:\n\n" +
    "• Website Development\n" +
    "• AI Chatbots\n" +
    "• Digital Marketing\n" +
    "• SEO and Google Business Profile\n" +
    "• Pricing and Contact Information\n\n" +
    "Use /clear to clear your conversation history.\n\n" +
    "Feel free to ask me any question!"
  );
});


// Display Telegram chat ID
bot.command("myid", async (ctx) => {
  await ctx.reply(`Your Telegram Chat ID: ${ctx.chat.id}`);
});


// Clear conversation history
bot.command("clear", async (ctx) => {
  const chatId = String(ctx.chat.id);

  try {
    await enqueueChatTask(chatId, async () => {
      await connectDB();

      await Conversation.deleteOne({ chatId });

      await ctx.reply(
        "Your conversation history has been cleared. 🧹\n\n" +
        "Let's start fresh! How can I help you?"
      );
    });

  } catch (error) {
    console.error("Clear conversation error:", error.message);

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


  // ----------------------------------------------
  // A. Typing indicator
  // ----------------------------------------------

  try {
    await ctx.sendChatAction("typing");
  } catch (error) {
    console.warn("Typing indicator failed:", error.message);
  }


  // ----------------------------------------------
  // B. Retrieve conversation history
  // ----------------------------------------------

  try {
    history = await getConversationHistory(chatId);

  } catch (error) {
    console.error(
      "Conversation history retrieval failed:",
      error.message
    );

    // Continue without previous conversation history.
    // MongoDB failure should not prevent AI generation.
    history = [];
  }


  // ----------------------------------------------
  // C. Generate AI response
  // ----------------------------------------------

  try {
    response = await generateAIResponse(message, history);

    // Mark AI success immediately.
    // Do not wait for MongoDB to save the response.
    aiResponseGenerated = true;

  } catch (error) {
    console.error("AI response generation failed:", error.message);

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
  }


  // ----------------------------------------------
  // E. Save conversation independently
  // ----------------------------------------------

  try {
    await saveConversation(chatId, message, response);

    console.log("Conversation saved successfully.");

  } catch (error) {
    console.error(
      "Conversation saving failed:",
      error.message
    );

    // Do not discard the AI response.
    // Do not stop lead processing.
  }


  // ----------------------------------------------
  // F. Extract and save potential leads
  // ----------------------------------------------

  // Only analyze successful AI conversations.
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
  }
};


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

bot.launch();

console.log("Gadaa AI Support is running...");

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
