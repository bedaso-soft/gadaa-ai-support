
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const { connectDB } = await import("../src/lib/mongodb.js");
const mongoose = (await import("mongoose")).default;

async function testDatabase() {
  try {
    await connectDB();

    console.log("MongoDB Atlas connection successful!");
    console.log("Database:", mongoose.connection.name);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

await testDatabase();
