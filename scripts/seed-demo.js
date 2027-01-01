import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

import mongoose from "mongoose";
import Lead from "../src/models/Lead.js";
import Conversation from "../src/models/Conversation.js";
import ConversationMessage from "../src/models/ConversationMessage.js";
import ActivityLog from "../src/models/ActivityLog.js";

function assertSafeEnvironment() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo data when NODE_ENV=production.");
  }
  if (process.env.SEED_DEMO_DATA !== "true") {
    throw new Error("SEED_DEMO_DATA=true is required to run the demo seed script.");
  }
  const demoUri = process.env.MONGODB_DEMO_URI;
  if (!demoUri) {
    throw new Error(
      "MONGODB_DEMO_URI is required and must point to a dedicated development database (e.g. gadaa_ai_support_dev)."
    );
  }
  if (process.env.MONGODB_URI && demoUri.trim() === process.env.MONGODB_URI.trim()) {
    throw new Error(
      "Safety check failed: MONGODB_DEMO_URI must NOT match MONGODB_URI. Use a separate development database."
    );
  }
  return demoUri;
}

function daysAgo(days, hourOffset = 0) {
  const now = Date.now();
  return new Date(now - days * 24 * 60 * 60 * 1000 - hourOffset * 60 * 60 * 1000);
}

function truncatePreview(text, max = 140) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + "…";
}

// 12 fictional leads:
// Status counts: 5 new, 4 contacted, 3 closed
// Date counts: 8 leads created within the last 7 days
const DEMO_LEADS = [
  {
    chatId: "demo-chat-1001",
    businessName: "Yaden Hotel",
    service: "Website Development",
    status: "new",
    customerName: "",
    contact: "",
    requirements:
      "Hotel website with online room booking flow, room descriptions, photo gallery, location map, and contact information.",
    createdDaysAgo: 0.4,
    updatedDaysAgo: 0.2,
  },
  {
    chatId: "demo-chat-1002",
    businessName: "Jimma Bean Cafe",
    service: "AI Chatbots",
    status: "new",
    customerName: "",
    contact: "",
    requirements:
      "AI customer support assistant for Telegram to answer common cafe questions about menu items, opening hours, and branch location.",
    createdDaysAgo: 1,
    updatedDaysAgo: 0.8,
  },
  {
    chatId: "demo-chat-1003",
    businessName: "Abay Boutique",
    service: "Digital Marketing and Advertising",
    status: "contacted",
    customerName: "",
    contact: "",
    requirements:
      "Digital promotion and advertising campaigns to improve brand awareness for seasonal apparel collections.",
    createdDaysAgo: 2,
    updatedDaysAgo: 1.2,
  },
  {
    chatId: "demo-chat-1004",
    businessName: "Tulu Guest House",
    service: "SEO and Google Business Profile",
    status: "new",
    customerName: "",
    contact: "",
    requirements:
      "Improve Google visibility and optimize the Google Business Profile so travelers can discover the guest house online.",
    createdDaysAgo: 2.5,
    updatedDaysAgo: 2.5,
  },
  {
    chatId: "demo-chat-1005",
    businessName: "Oromo Craft Store",
    service: "Website Development",
    status: "contacted",
    customerName: "",
    contact: "",
    requirements:
      "Responsive product showcase website for handmade crafts with category browsing and customer inquiry details.",
    createdDaysAgo: 3,
    updatedDaysAgo: 1.7,
  },
  {
    chatId: "demo-chat-1006",
    businessName: "Green Valley Restaurant",
    service: "AI Chatbots",
    status: "new",
    customerName: "",
    contact: "",
    requirements:
      "Automated assistant to reply to customer inquiries about catering packages, reservations, and daily specials.",
    createdDaysAgo: 4,
    updatedDaysAgo: 3.5,
  },
  {
    chatId: "demo-chat-1007",
    businessName: "Bishoftu Learning Center",
    service: "Website Development",
    status: "closed",
    customerName: "",
    contact: "",
    requirements:
      "Informational website outlining training courses, schedules, campus overview, and student inquiry guidance.",
    createdDaysAgo: 5,
    updatedDaysAgo: 2,
  },
  {
    chatId: "demo-chat-1008",
    businessName: "Buna Corner Cafe",
    service: "Digital Marketing and Advertising",
    status: "contacted",
    customerName: "",
    contact: "",
    requirements:
      "Social media advertising campaign to attract weekday morning visitors and promote newly introduced coffee blends.",
    createdDaysAgo: 6,
    updatedDaysAgo: 3,
  },
  {
    chatId: "demo-chat-1009",
    businessName: "Lensa Apartments",
    service: "Website Development",
    status: "new",
    customerName: "",
    contact: "",
    requirements:
      "Modern apartment listing website with floor plans, amenity highlights, photo galleries, and tenant inquiry section.",
    createdDaysAgo: 11,
    updatedDaysAgo: 9,
  },
  {
    chatId: "demo-chat-1010",
    businessName: "Horizon Clinic",
    service: "AI Chatbots",
    status: "closed",
    customerName: "",
    contact: "",
    requirements:
      "Customer support chatbot answering general questions about clinic departments, working hours, and directions.",
    createdDaysAgo: 15,
    updatedDaysAgo: 8,
  },
  {
    chatId: "demo-chat-1011",
    businessName: "Rift Valley Trading",
    service: "SEO and Google Business Profile",
    status: "closed",
    customerName: "",
    contact: "",
    requirements:
      "Search engine optimization and Google Business Profile setup to strengthen B2B discoverability across regional searches.",
    createdDaysAgo: 21,
    updatedDaysAgo: 12,
  },
  {
    chatId: "demo-chat-1012",
    businessName: "Kality Fitness Studio",
    service: "Digital Marketing and Advertising",
    status: "contacted",
    customerName: "",
    contact: "",
    requirements:
      "Targeted online advertising to promote quarterly membership plans and weekend fitness workshops.",
    createdDaysAgo: 26,
    updatedDaysAgo: 10,
  },
];

// 18 synthetic conversations: 12 linked to demo leads + 6 general inquiries
const DEMO_CONVERSATIONS = [
  {
    chatId: "demo-chat-1001",
    username: "yaden_hospitality",
    firstName: "Yaden",
    lastName: "Hotel",
    daysAgoStart: 0.4,
    turns: [
      ["Hello, we run Yaden Hotel and need a modern website for our guests.", "Hello! Welcome to Gadaa Digital Solutions. We offer Website Development for businesses and organizations. What key features would you like your hotel website to include?"],
      ["It should have room booking, room descriptions, images, and contact information.", "Thanks for sharing those details. A modern, responsive hotel website with room descriptions, photos, contact info, and booking functionality is something our team can scope with you. Pricing depends on the exact requirements—would you like to note any additional languages or payment needs?"],
    ],
  },
  {
    chatId: "demo-chat-1002",
    username: "jimmabean_demo",
    firstName: "Jimma",
    lastName: "Cafe",
    daysAgoStart: 1,
    turns: [
      ["Hi! Do you build AI chatbots for coffee shops?", "Hello! Yes, Gadaa Digital Solutions offers AI Chatbots and customer support automation. What kind of questions would you like the assistant to handle for your cafe?"],
      ["We want it to answer common cafe questions like opening hours, menu, and location for Jimma Bean Cafe.", "That is a great use case for our AI Chatbots service. The exact scope and pricing depend on your requirements and preferred channels. Are there any other questions customers ask frequently?"],
    ],
  },
  {
    chatId: "demo-chat-1003",
    username: "abay_boutique",
    firstName: "Abay",
    lastName: "Boutique",
    daysAgoStart: 2,
    turns: [
      ["We want to run digital advertising to make more people aware of Abay Boutique.", "Welcome! We provide Digital Marketing and Advertising services to help businesses reach their target audiences. What type of products are you looking to promote?"],
      ["Mainly seasonal fashion and boutique apparel.", "Got it! Promoting seasonal collections through targeted digital campaigns aligns well with our service. Pricing depends on your project scope and goals."],
    ],
  },
  {
    chatId: "demo-chat-1004",
    username: "tulu_guesthouse",
    firstName: "Tulu",
    lastName: "Guest",
    daysAgoStart: 2.5,
    turns: [
      ["Can you help Tulu Guest House show up better on Google Maps?", "Yes! We offer SEO and Google Business Profile services to help improve online visibility. Tell me a bit more about what you want to achieve."],
      ["We need better visibility when travelers search for guest houses in our area.", "Understood. The exact scope of SEO and Google Business Profile work depends on your business setup and must be confirmed with our team."],
    ],
  },
  {
    chatId: "demo-chat-1005",
    username: "oromocraft_demo",
    firstName: "Oromo",
    lastName: "Craft",
    daysAgoStart: 3,
    turns: [
      ["Hello, I need a website to display handmade items from Oromo Craft Store.", "Hello! Our Website Development service designs modern, responsive websites for businesses. Would you like customers to browse categories and submit inquiries?"],
      ["Yes, categories with clean photos and a simple inquiry page.", "Great! Responsive showcase sites are tailored to your product catalog and requirements. Pricing depends on the final scope."],
    ],
  },
  {
    chatId: "demo-chat-1006",
    username: "greenvalley_rest",
    firstName: "Green Valley",
    lastName: "Restaurant",
    daysAgoStart: 4,
    turns: [
      ["We're Green Valley Restaurant. Can a chatbot answer catering and daily special questions?", "Yes, our AI Chatbots service focuses on customer support automation to help businesses answer common questions efficiently. What messaging platform do your customers use most?"],
      ["Mostly Telegram right now.", "Telegram is a strong fit for automated customer support. Exact features and pricing depend on your project scope."],
    ],
  },
  {
    chatId: "demo-chat-1007",
    username: "bishoftu_learn",
    firstName: "Bishoftu",
    lastName: "Learning",
    daysAgoStart: 5,
    turns: [
      ["We need a website for Bishoftu Learning Center showing our courses and schedules.", "Hello! Gadaa Digital Solutions offers Website Development tailored to organizations. Will you need pages for individual courses and campus info?"],
      ["Yes, course overview, schedule table, and contact page.", "That sounds clear. Our team confirms exact scope, timeline, and quotation based on your final page structure."],
    ],
  },
  {
    chatId: "demo-chat-1008",
    username: "bunacorner_demo",
    firstName: "Buna",
    lastName: "Corner",
    daysAgoStart: 6,
    turns: [
      ["Interested in digital marketing for Buna Corner Cafe.", "Welcome! We offer Digital Marketing and Advertising to help businesses reach their target audience. Are you launching a new promotion or building general awareness?"],
      ["We want to promote our morning coffee specials and new blends.", "Thanks for sharing! Exact campaign scope and pricing are confirmed based on your goals."],
    ],
  },
  {
    chatId: "demo-chat-1009",
    username: "lensa_apts",
    firstName: "Lensa",
    lastName: "Apartments",
    daysAgoStart: 11,
    turns: [
      ["Can you build an apartment listing website for Lensa Apartments?", "Yes, we provide modern, responsive Website Development. Would you like floor plans, photo galleries, and amenities displayed?"],
      ["Yes, all three plus a way for prospective tenants to see contact info.", "Understood. We'd be happy to outline the scope once the number of units and pages are confirmed."],
    ],
  },
  {
    chatId: "demo-chat-1010",
    username: "horizon_clinic_demo",
    firstName: "Horizon",
    lastName: "Clinic",
    daysAgoStart: 15,
    turns: [
      ["We're looking for an AI chatbot for Horizon Clinic to answer hours and directions.", "Hello! Our AI Chatbots service can help automate answers to general informational questions like working hours and location."],
      ["Great, nothing involving medical advice—just departments and directions.", "That's a very responsible scope. Exact configuration and pricing depend on the final project requirements."],
    ],
  },
  {
    chatId: "demo-chat-1011",
    username: "riftvalley_trade",
    firstName: "Rift Valley",
    lastName: "Trading",
    daysAgoStart: 21,
    turns: [
      ["Rift Valley Trading wants to improve search engine visibility.", "Welcome! We offer SEO and Google Business Profile services to strengthen your online visibility. Do you already have a Google Business Profile set up?"],
      ["Not yet, we need help getting started properly.", "Got it! Setting up and improving online visibility can be scoped once we confirm your business details."],
    ],
  },
  {
    chatId: "demo-chat-1012",
    username: "kality_fitness",
    firstName: "Kality",
    lastName: "Fitness",
    daysAgoStart: 26,
    turns: [
      ["Can Gadaa Digital Solutions help advertise Kality Fitness Studio?", "Hello! Yes, we provide Digital Marketing and Advertising to help businesses reach local audiences. What promotions are you planning?"],
      ["Quarterly memberships and weekend group workshops.", "Thanks for sharing! Exact deliverables and quotation depend on your campaign goals."],
    ],
  },
  // 6 general inquiries (no associated lead)
  {
    chatId: "demo-chat-1013",
    username: "curious_visitor",
    firstName: "Selam",
    lastName: "",
    daysAgoStart: 0.7,
    turns: [
      ["What services does Gadaa Digital Solutions offer?", "Here are the four core services offered by Gadaa Digital Solutions:\n1. Website Development\n2. AI Chatbots\n3. Digital Marketing and Advertising\n4. SEO and Google Business Profile\n\nWhich one would you like to learn more about?"],
      ["Thank you, just checking for now!", "You're welcome! Feel free to ask anytime if you have questions."],
    ],
  },
  {
    chatId: "demo-chat-1014",
    username: "general_pricing",
    firstName: "Dawit",
    lastName: "",
    daysAgoStart: 1.5,
    turns: [
      ["How much do your services cost?", "Pricing depends on your project's specific requirements. Please contact our team for a quotation once you have a project scope in mind."],
    ],
  },
  {
    chatId: "demo-chat-1015",
    username: "human_support_q",
    firstName: "Hanna",
    lastName: "",
    daysAgoStart: 3.2,
    turns: [
      ["Can I speak directly with a human from your team?", "Human support is available. However, I cannot automatically connect you to a team member yet. You can reach our team via @midhaksa, bedasodersu2@gmail.com, or 0972935131 (+251972935131)."],
    ],
  },
  {
    chatId: "demo-chat-1016",
    username: "seo_question",
    firstName: "Miki",
    lastName: "",
    daysAgoStart: 7.5,
    turns: [
      ["What is the difference between SEO and a Google Business Profile?", "SEO helps improve your website's visibility in search engine results, while a Google Business Profile helps customers find your business details on Google search and maps."],
    ],
  },
  {
    chatId: "demo-chat-1017",
    username: "chatbot_info",
    firstName: "Roba",
    lastName: "",
    daysAgoStart: 13,
    turns: [
      ["Can AI chatbots replace all customer support staff?", "AI chatbots are great for automating common questions and guiding customers quickly, while complex inquiries still benefit from human team members."],
    ],
  },
  {
    chatId: "demo-chat-1018",
    username: "startup_explorer",
    firstName: "Bona",
    lastName: "",
    daysAgoStart: 19,
    turns: [
      ["Do you work on custom digital projects?", "Yes, Gadaa Digital Solutions handles custom projects tailored to each organization's requirements. Exact scope is always confirmed before work begins."],
    ],
  },
];

const DEMO_ACTIVITIES = [
  {
    action: "lead.created",
    entityType: "lead",
    entityId: "demo-chat-1001",
    description: "New lead created — Yaden Hotel",
    daysAgo: 0.4,
    metadata: { service: "Website Development" },
  },
  {
    action: "lead.updated",
    entityType: "lead",
    entityId: "demo-chat-1002",
    description: "Lead updated — Jimma Bean Cafe",
    daysAgo: 0.8,
    metadata: { service: "AI Chatbots" },
  },
  {
    action: "lead.status_changed",
    entityType: "lead",
    entityId: "demo-chat-1003",
    description: "Lead status changed — Abay Boutique (new → contacted)",
    daysAgo: 1.2,
    metadata: { service: "Digital Marketing and Advertising", status: "contacted" },
  },
  {
    action: "conversation.received",
    entityType: "conversation",
    entityId: "demo-chat-1006",
    description: "New conversation received — Green Valley Restaurant",
    daysAgo: 4,
    metadata: { chatId: "demo-chat-1006" },
  },
  {
    action: "system.health_check",
    entityType: "system",
    entityId: "health",
    description: "Sample service health check completed",
    daysAgo: 0.1,
    metadata: { mode: "demo-seed" },
  },
];

async function seedDemo() {
  const demoUri = assertSafeEnvironment();

  await mongoose.connect(demoUri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 10000,
  });

  const dbName = mongoose.connection.name;
  console.log(`Connected to development database: ${dbName}`);

  // Idempotent upserts for the 12 leads
  let leadUpserts = 0;
  for (const item of DEMO_LEADS) {
    const createdAt = daysAgo(item.createdDaysAgo);
    const updatedAt = daysAgo(item.updatedDaysAgo);

    const existing = await Lead.findOne({
      chatId: item.chatId,
      isDemo: true,
    }).lean();

    if (!existing) {
      await Lead.collection.insertOne({
        chatId: item.chatId,
        service: item.service,
        businessName: item.businessName,
        requirements: item.requirements,
        customerName: item.customerName,
        contact: item.contact,
        status: item.status,
        isDemo: true,
        lastUpdatedBy: null,
        lastUpdatedByName: "",
        createdAt,
        updatedAt,
      });
      leadUpserts += 1;
    }
  }

  // Idempotent upserts for 18 conversations & message archives
  let convUpserts = 0;
  let messageInserts = 0;

  for (const conv of DEMO_CONVERSATIONS) {
    const startMs = daysAgo(conv.daysAgoStart).getTime();
    const existingConv = await Conversation.findOne({ chatId: conv.chatId }).lean();

    const flatMessages = [];
    let idx = 0;
    for (const [userText, assistantText] of conv.turns) {
      flatMessages.push({
        chatId: conv.chatId,
        role: "user",
        content: userText,
        timestamp: new Date(startMs + idx * 60000),
        telegramUpdateId: null,
        telegramMessageId: `demo-${conv.chatId}-m-${idx}`,
        isDemo: true,
      });
      idx += 1;
      flatMessages.push({
        chatId: conv.chatId,
        role: "assistant",
        content: assistantText,
        timestamp: new Date(startMs + idx * 60000),
        telegramUpdateId: null,
        telegramMessageId: `demo-${conv.chatId}-m-${idx}`,
        isDemo: true,
      });
      idx += 1;
    }

    const lastMsg = flatMessages[flatMessages.length - 1];

    if (!existingConv) {
      await Conversation.collection.insertOne({
        chatId: conv.chatId,
        username: conv.username,
        firstName: conv.firstName,
        lastName: conv.lastName,
        createdAt: new Date(startMs),
        updatedAt: lastMsg.timestamp,
        lastActivityAt: lastMsg.timestamp,
        lastMessagePreview: truncatePreview(lastMsg.content),
        messageCount: flatMessages.length,
        contextClearedAt: null,
        isDemo: true,
      });
      convUpserts += 1;
    }

    const existingMsgCount = await ConversationMessage.countDocuments({
      chatId: conv.chatId,
      isDemo: true,
    });

    if (existingMsgCount === 0) {
      await ConversationMessage.insertMany(flatMessages, { ordered: true });
      messageInserts += flatMessages.length;
    }
  }

  // Idempotent sample activity logs
  let activityInserts = 0;
  for (const act of DEMO_ACTIVITIES) {
    const exists = await ActivityLog.findOne({
      isDemo: true,
      action: act.action,
      entityId: act.entityId,
      description: act.description,
    }).lean();

    if (!exists) {
      await ActivityLog.create({
        actorAdminId: null,
        actorName: "System",
        action: act.action,
        entityType: act.entityType,
        entityId: act.entityId,
        description: act.description,
        metadata: act.metadata,
        isDemo: true,
        timestamp: daysAgo(act.daysAgo),
      });
      activityInserts += 1;
    }
  }

  const totalLeads = await Lead.countDocuments({ isDemo: true });
  const totalConvs = await Conversation.countDocuments({ isDemo: true });
  console.log("Demo seed finished safely:");
  console.log(`  Leads inserted: ${leadUpserts} (total demo leads: ${totalLeads})`);
  console.log(`  Conversations inserted: ${convUpserts} (total demo conversations: ${totalConvs})`);
  console.log(`  Messages inserted: ${messageInserts}`);
  console.log(`  Activities inserted: ${activityInserts}`);
}

try {
  await seedDemo();
} catch (error) {
  console.error("Demo seed aborted:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
