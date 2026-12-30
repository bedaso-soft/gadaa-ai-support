import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "default",
    },

    organizationName: {
      type: String,
      trim: true,
      default: "Gadaa Digital Solutions",
    },

    productName: {
      type: String,
      trim: true,
      default: "Gadaa AI Support",
    },

    timezone: {
      type: String,
      trim: true,
      default: "Africa/Addis_Ababa",
    },

    dateFormat: {
      type: String,
      enum: ["MMM d, yyyy", "yyyy-MM-dd", "dd/MM/yyyy"],
      default: "MMM d, yyyy",
    },

    appearance: {
      type: String,
      enum: ["light", "dark", "system"],
      default: "light",
    },

    notifications: {
      newLeadTelegram: {
        type: Boolean,
        default: true,
      },
      leadUpdateTelegram: {
        type: Boolean,
        default: true,
      },
    },

    botTelemetry: {
      mode: {
        type: String,
        enum: ["polling", "webhook"],
        default: "polling",
      },
      botName: {
        type: String,
        default: "",
      },
      botUsername: {
        type: String,
        default: "",
      },
      lastTelegramUpdateAt: {
        type: Date,
        default: null,
      },
      lastTelegramCheckAt: {
        type: Date,
        default: null,
      },
      lastTelegramError: {
        type: String,
        default: "",
      },
      lastGroqSuccessAt: {
        type: Date,
        default: null,
      },
      lastGroqCheckAt: {
        type: Date,
        default: null,
      },
      lastGroqError: {
        type: String,
        default: "",
      },
      lastMongoCheckAt: {
        type: Date,
        default: null,
      },
      lastMongoError: {
        type: String,
        default: "",
      },
      lastProcessedUpdateAt: {
        type: Date,
        default: null,
      },
      lastProcessedError: {
        type: String,
        default: "",
      },
      recentFailureCount: {
        type: Number,
        default: 0,
      },
      cachedHealth: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },
      cachedHealthAt: {
        type: Date,
        default: null,
      },
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  {
    collection: "settings",
    timestamps: true,
  }
);

const Settings =
  mongoose.models.Settings ||
  mongoose.model("Settings", settingsSchema);

export default Settings;
