import mongoose from "mongoose";

const telegramUpdateSchema = new mongoose.Schema(
  {
    updateId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    chatId: {
      type: String,
      default: "",
      index: true,
    },

    updateType: {
      type: String,
      default: "unknown",
    },

    receivedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: "telegramUpdates",
    timestamps: false,
  }
);

// Automatically expire processed update markers after 7 days.
telegramUpdateSchema.index({ receivedAt: 1 }, { expireAfterSeconds: 604800 });

const TelegramUpdate =
  mongoose.models.TelegramUpdate ||
  mongoose.model("TelegramUpdate", telegramUpdateSchema);

export default TelegramUpdate;
