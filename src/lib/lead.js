
import { connectDB } from "./mongodb.js";
import Lead from "../models/Lead.js";

export async function saveLead({
  chatId,
  service,
  businessName,
  requirements,
  customerName,
  contact,
}) {
  if (!chatId || !service) {
    throw new Error("chatId and service are required.");
  }

  await connectDB();

  const cleanService = service.trim();

  const filter = {
    chatId,
    service: cleanService,
    status: { $in: ["new", "contacted"] },
  };

  const existingLead = await Lead.findOne(filter).lean();

  const optionalFields = {
    businessName,
    requirements,
    customerName,
    contact,
  };

  const fieldsToUpdate = {};
  const updatedFields = [];

  const normalize = (value) =>
    (value || "").trim().replace(/\s+/g, " ").toLowerCase();

  for (const [field, value] of Object.entries(optionalFields)) {
    if (typeof value !== "string" || !value.trim()) {
      continue;
    }

    const newValue = value.trim();
    const oldValue = existingLead?.[field] || "";

    // Ignore information that has not actually changed.
    if (normalize(newValue) === normalize(oldValue)) {
      continue;
    }

    fieldsToUpdate[field] = newValue;

    if (existingLead) {
      updatedFields.push({
        field,
        value: newValue,
      });
    }
  }

  // No changes? Return without unnecessary database updates.
  if (existingLead && updatedFields.length === 0) {
    return {
      lead: existingLead,
      created: false,
      updatedFields: [],
    };
  }

  const lead = await Lead.findOneAndUpdate(
    filter,
    {
      $set: fieldsToUpdate,
      $setOnInsert: {
        chatId,
        service: cleanService,
        status: "new",
      },
    },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return {
    lead,
    created: !existingLead,
    updatedFields,
  };
}
