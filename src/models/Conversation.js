import mongoose from "mongoose";

const legacyMessageSchema = new mongoose.Schema(
  {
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
    },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    chatId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    username: {
      type: String,
      trim: true,
      default: "",
    },

    firstName: {
      type: String,
      trim: true,
      default: "",
    },

    lastName: {
      type: String,
      trim: true,
      default: "",
    },

    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    lastMessagePreview: {
      type: String,
      trim: true,
      default: "",
    },

    messageCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    contextClearedAt: {
      type: Date,
      default: null,
    },

    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Legacy embedded messages preserved only for safe idempotent migration.
    // Excluded by default from queries; new messages are stored in conversationMessages.
    messages: {
      type: [legacyMessageSchema],
      default: undefined,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ isDemo: 1, lastActivityAt: -1 });

const Conversation =
  mongoose.models.Conversation ||
  mongoose.model("Conversation", conversationSchema);

export default Conversation;
