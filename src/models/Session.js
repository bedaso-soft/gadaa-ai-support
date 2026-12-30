import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    userAgent: {
      type: String,
      default: "",
      maxlength: 300,
    },

    ipAddress: {
      type: String,
      default: "",
      maxlength: 100,
    },

    loginMethod: {
      type: String,
      enum: ["password", "google", "invite"],
      default: "password",
    },

    rememberMe: {
      type: Boolean,
      default: false,
    },

    lastActiveAt: {
      type: Date,
      default: Date.now,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    revokedAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    collection: "sessions",
    timestamps: true,
  }
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ adminId: 1, revokedAt: 1, lastActiveAt: -1 });

const Session =
  mongoose.models.Session ||
  mongoose.model("Session", sessionSchema);

export default Session;
