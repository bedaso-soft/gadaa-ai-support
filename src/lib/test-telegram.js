import "dotenv/config";
import { Telegraf } from "telegraf";

async function testTelegram() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new Error("Telegram token is missing.");
  }

  const bot = new Telegraf(token);

  try {
    const botInfo = await bot.telegram.getMe();

    console.log("Telegram connection successful!");
    console.log("Bot name:", botInfo.first_name);
    console.log("Bot username:", `@${botInfo.username}`);
  } catch (error) {
    console.error("Telegram connection failed:", error.message);
  }
}

testTelegram();