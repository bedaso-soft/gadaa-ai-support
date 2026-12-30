import mongoose from "mongoose";

const conversationMessageSchema = new mongoose.Schema(
  {
    chatId: {
      type: String,
      required: true,
      index: true,
    },

    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },

    telegramUpdateId: {
      type: String,
      default: null,
    },

    telegramMessageId: {
      type: String,
      default: null,
    },

    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    collection: "conversationMessages",
    timestamps: false,
  }
);

conversationMessageSchema.index({ chatId: 1, timestamp: 1 });
conversationMessageSchema.index({ chatId: 1, timestamp: -1 });
conversationMessageSchema.index(
  { chatId: 1, telegramMessageId: 1, role: 1 },
  {
    unique: true,
    partialFilterExpression: {
      telegramMessageId: { $type: "string" },
    },
  }
);

const ConversationMessage =
  mongoose.models.ConversationMessage ||
  mongoose.model("ConversationMessage", conversationMessageSchema);

export default ConversationMessage;
