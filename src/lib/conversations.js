import { connectDB } from "./mongodb.js";
import Conversation from "../models/Conversation.js";
import ConversationMessage from "../models/ConversationMessage.js";

export const AI_CONTEXT_LIMIT = 12;

function truncatePreview(text, max = 140) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + "…";
}

/**
 * Retrieve the latest AI context messages for a customer chat.
 * Only messages newer than `contextClearedAt` are eligible, and at most
 * the latest 12 messages are returned in chronological order.
 */
export async function getAIContextHistory(chatId, limit = AI_CONTEXT_LIMIT) {
  await connectDB();

  const normalizedChatId = String(chatId);
  const conversation = await Conversation.findOne({ chatId: normalizedChatId })
    .select("contextClearedAt")
    .lean();

  const filter = { chatId: normalizedChatId };
  if (conversation?.contextClearedAt) {
    filter.timestamp = { $gt: conversation.contextClearedAt };
  }

  const messages = await ConversationMessage.find(filter)
    .sort({ timestamp: -1, _id: -1 })
    .limit(limit)
    .select("role content timestamp")
    .lean();

  return messages
    .reverse()
    .map(({ role, content }) => ({ role, content }));
}

/**
 * Append a user + assistant message pair to the full conversation archive
 * and update conversation metadata without truncating historical messages.
 */
export async function appendConversationTurn({
  chatId,
  userMessage,
  assistantMessage,
  profile = {},
  telegramUpdateId = null,
  telegramMessageId = null,
  isDemo = false,
}) {
  await connectDB();

  const normalizedChatId = String(chatId);
  const userTime = new Date();
  const assistantTime = new Date(userTime.getTime() + 1);

  const userDoc = {
    chatId: normalizedChatId,
    role: "user",
    content: String(userMessage || "").trim(),
    timestamp: userTime,
    telegramUpdateId: telegramUpdateId ? String(telegramUpdateId) : null,
    telegramMessageId: telegramMessageId ? String(telegramMessageId) : null,
    isDemo: Boolean(isDemo),
  };

  const assistantDoc = {
    chatId: normalizedChatId,
    role: "assistant",
    content: String(assistantMessage || "").trim(),
    timestamp: assistantTime,
    telegramUpdateId: telegramUpdateId ? String(telegramUpdateId) : null,
    telegramMessageId: telegramMessageId ? String(telegramMessageId) : null,
    isDemo: Boolean(isDemo),
  };

  let insertedCount = 0;
  try {
    const inserted = await ConversationMessage.insertMany(
      [userDoc, assistantDoc],
      { ordered: true }
    );
    insertedCount = inserted.length;
  } catch (error) {
    if (error?.code === 11000) {
      return { duplicated: true, insertedCount: 0 };
    }
    throw error;
  }

  const profileSet = {};
  if (typeof profile.username === "string" && profile.username.trim()) {
    profileSet.username = profile.username.trim();
  }
  if (typeof profile.firstName === "string" && profile.firstName.trim()) {
    profileSet.firstName = profile.firstName.trim();
  }
  if (typeof profile.lastName === "string" && profile.lastName.trim()) {
    profileSet.lastName = profile.lastName.trim();
  }

  await Conversation.updateOne(
    { chatId: normalizedChatId },
    {
      $set: {
        ...profileSet,
        lastActivityAt: assistantTime,
        lastMessagePreview: truncatePreview(assistantDoc.content || userDoc.content),
      },
      $inc: { messageCount: insertedCount },
      $setOnInsert: {
        chatId: normalizedChatId,
        contextClearedAt: null,
        isDemo: Boolean(isDemo),
      },
    },
    { upsert: true }
  );

  return { duplicated: false, insertedCount };
}

/**
 * Mark active AI context cleared without deleting archived messages.
 * All messages created before this marker stay visible to administrators.
 */
export async function clearConversationContext(chatId) {
  await connectDB();

  const normalizedChatId = String(chatId);
  const clearedAt = new Date();

  return await Conversation.findOneAndUpdate(
    { chatId: normalizedChatId },
    {
      $set: {
        contextClearedAt: clearedAt,
      },
      $setOnInsert: {
        chatId: normalizedChatId,
        lastActivityAt: clearedAt,
        messageCount: 0,
        lastMessagePreview: "",
        isDemo: false,
      },
    },
    { upsert: true, returnDocument: "after" }
  );
}
