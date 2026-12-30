import mongoose from "mongoose";

const rateLimitSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    count: {
      type: Number,
      default: 1,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    collection: "rateLimits",
    timestamps: false,
  }
);

rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RateLimit =
  mongoose.models.RateLimit ||
  mongoose.model("RateLimit", rateLimitSchema);

export default RateLimit;
