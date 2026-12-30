import mongoose from "mongoose";

export const ADMIN_ROLES = ["owner", "admin", "support"];
export const ADMIN_STATUSES = ["active", "inactive", "invited"];

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    passwordHash: {
      type: String,
      default: null,
      select: false,
    },

    role: {
      type: String,
      enum: ADMIN_ROLES,
      default: "support",
      index: true,
    },

    status: {
      type: String,
      enum: ADMIN_STATUSES,
      default: "active",
      index: true,
    },

    googleSub: {
      type: String,
      default: null,
    },

    authProviders: {
      type: [String],
      enum: ["password", "google"],
      default: [],
    },

    avatarUrl: {
      type: String,
      default: null,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

    lastLoginMethod: {
      type: String,
      default: null,
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    invitedAt: {
      type: Date,
      default: null,
    },

    activatedAt: {
      type: Date,
      default: null,
    },

    inviteTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    inviteTokenExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },

    passwordResetTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    passwordResetExpiresAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    collection: "admins",
    timestamps: true,
  }
);

adminSchema.index(
  { googleSub: 1 },
  {
    unique: true,
    partialFilterExpression: {
      googleSub: { $type: "string" },
    },
  }
);

const Admin =
  mongoose.models.Admin ||
  mongoose.model("Admin", adminSchema);

export default Admin;
