
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const { saveLead } = await import("../src/lib/lead.js");

try {
  const lead = await saveLead({
    chatId: "test-customer-001",
    service: "Website Development",
    businessName: "Yaden Hotel",
    requirements: "Hotel website with online room booking. 157 rooms.",
  });

  console.log("Lead saved successfully!");
  console.log(lead);
} catch (error) {
  console.error("Lead test failed:", error.message);
  process.exitCode = 1;
}
