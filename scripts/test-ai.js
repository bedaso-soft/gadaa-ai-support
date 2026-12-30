
import "dotenv/config";
import { generateAIResponse } from "../src/lib/ai.js";

const questions = [
  "Do you guarantee that my website will rank number one on Google?",
  "How much do you charge for a hotel website?",
  "I want to speak directly with a human from your team. Can you connect me?"
];

async function testAI() {
  for (const question of questions) {
    try {
      console.log("\n================================");
      console.log("Customer:", question);
      console.log("\nAI is thinking...\n");

      const answer = await generateAIResponse(question);

      console.log("Gadaa AI Support:");
      console.log(answer);
    } catch (error) {
      console.error("Test failed:", error.message);
    }
  }

  console.log("\nAll tests completed.");
}

testAI();
