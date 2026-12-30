import mongoose from "mongoose";

export const LEAD_STATUSES = ["new", "contacted", "closed"];

export const LEAD_SERVICES = [
  "Website Development",
  "AI Chatbots",
  "Digital Marketing and Advertising",
  "SEO and Google Business Profile",
];

const leadSchema = new mongoose.Schema(
  {
    chatId: {
      type: String,
      required: true,
      index: true,
    },

    service: {
      type: String,
      required: true,
      trim: true,
    },

    businessName: {
      type: String,
      trim: true,
      default: "",
    },

    requirements: {
      type: String,
      trim: true,
      default: "",
    },

    customerName: {
      type: String,
      trim: true,
      default: "",
    },

    contact: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: "new",
    },

    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },

    lastUpdatedByName: {
      type: String,
      trim: true,
      default: "",
    },

    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ service: 1, createdAt: -1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ updatedAt: -1 });

const Lead =
  mongoose.models.Lead ||
  mongoose.model("Lead", leadSchema);

export default Lead;
