import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
  {
    actorAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
      index: true,
    },

    actorName: {
      type: String,
      trim: true,
      default: "System",
    },

    action: {
      type: String,
      required: true,
      index: true,
    },

    entityType: {
      type: String,
      required: true,
      index: true,
    },

    entityId: {
      type: String,
      default: "",
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    collection: "activityLogs",
    timestamps: false,
  }
);

activityLogSchema.index({ timestamp: -1 });
activityLogSchema.index({ isDemo: 1, timestamp: -1 });

const ActivityLog =
  mongoose.models.ActivityLog ||
  mongoose.model("ActivityLog", activityLogSchema);

export default ActivityLog;
