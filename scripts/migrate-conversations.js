import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

import mongoose from "mongoose";
import { connectDB } from "../src/lib/mongodb.js";
import Conversation from "../src/models/Conversation.js";
import ConversationMessage from "../src/models/ConversationMessage.js";

function truncatePreview(text, max = 140) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + "…";
}

async function migrateConversations() {
  await connectDB();

  console.log("Connected to database:", mongoose.connection.name);

  // Use raw collection read so we safely see legacy embedded `messages` arrays
  // without altering or dropping any existing documents.
  const rawConversations = await Conversation.collection.find({}).toArray();

  let scanned = 0;
  let migratedChats = 0;
  let insertedMessages = 0;
  let skippedChats = 0;

  for (const conv of rawConversations) {
    scanned += 1;
    const chatId = String(conv.chatId);
    const legacyMessages = Array.isArray(conv.messages) ? conv.messages : [];

    const existingArchiveCount = await ConversationMessage.countDocuments({ chatId });

    if (legacyMessages.length === 0) {
      // Still ensure metadata fields exist cleanly
      const latestArchived = await ConversationMessage.findOne({ chatId })
        .sort({ timestamp: -1, _id: -1 })
        .lean();

      const metaUpdate = {};
      if (typeof conv.messageCount !== "number") {
        metaUpdate.messageCount = existingArchiveCount;
      }
      if (!conv.lastActivityAt) {
        metaUpdate.lastActivityAt =
          latestArchived?.timestamp || conv.updatedAt || conv.createdAt || new Date();
      }
      if (typeof conv.lastMessagePreview !== "string") {
        metaUpdate.lastMessagePreview = latestArchived
          ? truncatePreview(latestArchived.content)
          : "";
      }
      if (Object.keys(metaUpdate).length > 0) {
        await Conversation.collection.updateOne(
          { _id: conv._id },
          { $set: metaUpdate }
        );
      }
      skippedChats += 1;
      continue;
    }

    // Idempotency: only insert legacy messages when archive doesn't already hold them
    if (existingArchiveCount === 0) {
      const baseTime = conv.updatedAt
        ? new Date(conv.updatedAt).getTime() - legacyMessages.length * 1000
        : Date.now() - legacyMessages.length * 1000;

      const docs = legacyMessages
        .filter((msg) => msg && (msg.role === "user" || msg.role === "assistant") && msg.content)
        .map((msg, index) => ({
          chatId,
          role: msg.role,
          content: String(msg.content).trim(),
          timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(baseTime + index * 1000),
          telegramUpdateId: null,
          telegramMessageId: null,
          isDemo: Boolean(conv.isDemo),
        }));

      if (docs.length > 0) {
        await ConversationMessage.insertMany(docs, { ordered: true });
        insertedMessages += docs.length;
        migratedChats += 1;
      }
    } else {
      skippedChats += 1;
    }

    const latestArchived = await ConversationMessage.findOne({ chatId })
      .sort({ timestamp: -1, _id: -1 })
      .lean();
    const totalCount = await ConversationMessage.countDocuments({ chatId });

    await Conversation.collection.updateOne(
      { _id: conv._id },
      {
        $set: {
          messageCount: totalCount,
          lastActivityAt:
            latestArchived?.timestamp || conv.lastActivityAt || conv.updatedAt || new Date(),
          lastMessagePreview: latestArchived
            ? truncatePreview(latestArchived.content)
            : conv.lastMessagePreview || "",
          contextClearedAt: conv.contextClearedAt ?? null,
        },
      }
    );
  }

  console.log("Migration completed safely:");
  console.log(`  Conversations scanned: ${scanned}`);
  console.log(`  Conversations migrated: ${migratedChats}`);
  console.log(`  Conversations skipped (already migrated or empty): ${skippedChats}`);
  console.log(`  Archived messages inserted: ${insertedMessages}`);
  console.log("  Note: Legacy embedded messages were preserved intact (non-destructive).");
}

try {
  await migrateConversations();
} catch (error) {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
