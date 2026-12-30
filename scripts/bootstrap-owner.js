import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

import mongoose from "mongoose";
import { connectDB } from "../src/lib/mongodb.js";
import Admin from "../src/models/Admin.js";
import { hashPassword } from "../src/lib/crypto.js";
import {
  isValidEmail,
  normalizeEmail,
  validatePasswordStrength,
} from "../src/lib/validation.js";
import { logActivity } from "../src/lib/activity.js";

async function bootstrapOwner() {
  const email = normalizeEmail(process.env.OWNER_EMAIL);
  const password = process.env.OWNER_PASSWORD;
  const name = String(process.env.OWNER_NAME || "Gadaa Owner").trim().slice(0, 120);

  if (!email || !password) {
    throw new Error(
      "OWNER_EMAIL and OWNER_PASSWORD must be provided via environment variables."
    );
  }

  if (!isValidEmail(email)) {
    throw new Error("OWNER_EMAIL is not a valid email address.");
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    throw new Error(`OWNER_PASSWORD invalid: ${passwordError}`);
  }

  await connectDB();

  const existingOwner = await Admin.findOne({ role: "owner" }).lean();
  if (existingOwner) {
    console.log(
      `Owner account already exists (${existingOwner.email}). Refusing to create another Owner.`
    );
    return;
  }

  const existingByEmail = await Admin.findOne({ email }).lean();
  if (existingByEmail) {
    throw new Error(
      "An administrator account with OWNER_EMAIL already exists with a non-owner role. Refusing automatic role escalation."
    );
  }

  const passwordHash = await hashPassword(password);

  const owner = await Admin.create({
    name,
    email,
    passwordHash,
    role: "owner",
    status: "active",
    authProviders: ["password"],
    activatedAt: new Date(),
  });

  await logActivity({
    actorAdminId: owner._id,
    actorName: owner.name,
    action: "admin.owner_bootstrapped",
    entityType: "admin",
    entityId: String(owner._id),
    description: `Initial Owner account created (${owner.email})`,
  });

  console.log("Initial Owner account created successfully!");
  console.log(`  Email: ${owner.email}`);
  console.log(`  Role: ${owner.role}`);
  console.log("  Database:", mongoose.connection.name);
}

try {
  await bootstrapOwner();
} catch (error) {
  console.error("Owner bootstrap failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
