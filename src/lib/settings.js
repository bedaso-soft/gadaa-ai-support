import { connectDB } from "./mongodb.js";
import Settings from "../models/Settings.js";

export const DEFAULT_SETTINGS = {
  key: "default",
  organizationName: "Gadaa Digital Solutions",
  productName: "Gadaa AI Support",
  timezone: "Africa/Addis_Ababa",
  dateFormat: "MMM d, yyyy",
  appearance: "light",
  notifications: {
    newLeadTelegram: true,
    leadUpdateTelegram: true,
  },
};

export async function getAppSettings() {
  await connectDB();
  let doc = await Settings.findOne({ key: "default" }).lean();
  if (!doc) {
    const created = await Settings.findOneAndUpdate(
      { key: "default" },
      { $setOnInsert: DEFAULT_SETTINGS },
      { upsert: true, returnDocument: "after" }
    );
    doc = created.toObject();
  }
  return doc;
}

export async function updateBotTelemetry(patch = {}) {
  try {
    await connectDB();
    const setFields = {};
    for (const [key, value] of Object.entries(patch)) {
      setFields[`botTelemetry.${key}`] = value;
    }
    if (Object.keys(setFields).length === 0) return null;

    return await Settings.findOneAndUpdate(
      { key: "default" },
      {
        $set: setFields,
        $setOnInsert: DEFAULT_SETTINGS,
      },
      { upsert: true, returnDocument: "after" }
    );
  } catch (error) {
    console.warn("Telemetry update failed:", error.message);
    return null;
  }
}

export async function incrementBotFailureCount(errorMessage) {
  try {
    await connectDB();
    return await Settings.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          "botTelemetry.lastProcessedError": String(errorMessage || "").slice(0, 240),
        },
        $inc: {
          "botTelemetry.recentFailureCount": 1,
        },
        $setOnInsert: DEFAULT_SETTINGS,
      },
      { upsert: true, returnDocument: "after" }
    );
  } catch (error) {
    console.warn("Failure telemetry increment failed:", error.message);
    return null;
  }
}
