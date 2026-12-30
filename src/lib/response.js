
import business from "../data/business.js";

export function getBusinessResponse(message) {
  const text = message.toLowerCase().trim();

  // Pricing questions
  if (
    text.includes("price") ||
    text.includes("pricing") ||
    text.includes("cost") ||
    text.includes("how much")
  ) {
    return business.policies.pricing;
  }

  // Contact questions
  if (
    text.includes("contact") ||
    text.includes("phone") ||
    text.includes("email") ||
    text.includes("reach")
  ) {
    const contact = business.contact;

    const details = [
      contact.telegram && `Telegram: ${contact.telegram}`,
      contact.email && `Email: ${contact.email}`,
      contact.phone && `Phone: ${contact.phone}`,
      contact.website && `Website: ${contact.website}`,
    ].filter(Boolean);

    return `You can contact ${business.name}:\n\n${details.join("\n")}`;
  }

  // Questions about all services
  if (
    text.includes("service") ||
    text.includes("offer") ||
    text.includes("what do you do") ||
    text.includes("what can you do")
  ) {
    const services = business.services
      .map(
        (service, index) =>
          `${index + 1}. ${service.name}\n${service.description}`
      )
      .join("\n\n");

    return `Here are the services offered by ${business.name}:\n\n${services}`;
  }

  // Questions about individual services
  const serviceKeywords = {
    "website development": ["website", "web development", "web design"],
    "ai chatbots": ["chatbot", "chat bot", "customer support automation"],
    "digital marketing and advertising": [
      "marketing",
      "advertising",
      "ads",
    ],
    "seo and google business profile": [
      "seo",
      "google business",
      "search engine",
    ],
  };

  for (const service of business.services) {
    const keywords = serviceKeywords[service.name.toLowerCase()] || [];

    if (keywords.some((keyword) => text.includes(keyword))) {
      return `${service.name}\n\n${service.description}`;
    }
  }

  // Unknown questions
  return `Thank you for contacting ${business.name}!\n\nI can help you learn about our services, pricing, and contact information.\n\nCould you please clarify what you'd like to know?`;
}
