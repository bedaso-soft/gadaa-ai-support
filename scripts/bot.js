import dotenv from "dotenv";

// Load .env.local first (matching Next.js convention), then fallback to .env
dotenv.config({ path: ".env.local" });
dotenv.config();

import { Telegraf } from "telegraf";
import { connectDB } from "../src/lib/mongodb.js";
import {
  updateBotTelemetry,
  incrementBotFailureCount,
} from "../src/lib/settings.js";
import { processTelegramUpdate } from "../src/lib/telegram-handler.js";

// ==================================================
// 1. BOT CONFIGURATION (LOCAL LONG POLLING)
// ==================================================

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing.");
}

const bot = new Telegraf(token);

// Process messages in order for each Telegram customer.
const chatQueues = new Map();

function enqueueChatTask(chatId, task) {
  const previousTask = chatQueues.get(chatId) || Promise.resolve();

  const currentTask = previousTask.catch(() => {}).then(task);

  chatQueues.set(chatId, currentTask);

  return currentTask.finally(() => {
    if (chatQueues.get(chatId) === currentTask) {
      chatQueues.delete(chatId);
    }
  });
}

// ==================================================
// 2. SHARED UPDATE HANDLER
// ==================================================

const sendMessage = (chatId, text) => bot.telegram.sendMessage(chatId, text);
const sendChatAction = (chatId, action) =>
  bot.telegram.sendChatAction(chatId, action);

// Routes /start, /help, /myid, /clear, and ordinary text messages
// through the same shared processor used by the production webhook route.
bot.on("text", async (ctx) => {
  const chatId = String(ctx.chat.id);

  try {
    await enqueueChatTask(chatId, () =>
      processTelegramUpdate(ctx.update, {
        mode: "polling",
        sendMessage,
        sendChatAction,
      })
    );
  } catch (error) {
    console.error("Message processing error:", error.message);
    await incrementBotFailureCount(error.message);

    try {
      await ctx.reply("Sorry, something went wrong. Please try again.");
    } catch (replyError) {
      console.error("Error sending failure response:", replyError.message);
    }
  }
});

// ==================================================
// 3. START BOT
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
