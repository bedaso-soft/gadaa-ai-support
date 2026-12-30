# Gadaa AI Support 🤖

**AI-Powered Customer Support by Gadaa Digital Solutions**

Gadaa AI Support is an AI-powered customer support platform designed to help businesses manage customer inquiries, understand project requirements, collect potential customer leads and maintain conversations through Telegram.

The platform combines a Telegram AI assistant with a web-based administration dashboard, providing a central place to monitor customer interactions, manage leads and oversee system operations.

---

## 🚀 Features

### 1. AI Customer Support
- AI-powered customer conversations using Groq.
- Natural and context-aware responses.
- Answers questions about business services.
- Understands customer needs and project requirements.
- Provides service and pricing information based on configured business data.
- Uses business-specific instructions to avoid unconfirmed promises.

### 2. Conversation Management
- Persistent customer conversation storage using MongoDB.
- Conversation history used as context for AI responses.
- Latest 12 messages used for AI context.
- Telegram conversation commands:
  - `/start` – Start the support assistant.
  - `/help` – Display available services and commands.
  - `/clear` – Clear conversation history.
  - `/myid` – Display Telegram chat ID.

### 3. Automatic Lead Collection
The AI identifies customers who express genuine interest in Gadaa Digital Solutions services.

Lead information includes:

- Telegram Chat ID.
- Service of interest.
- Business name.
- Project requirements.
- Customer name.
- Contact information.
- Lead status.

Supported services:

- Website Development.
- AI Chatbots.
- Digital Marketing and Advertising.
- SEO and Google Business Profile.

### 4. Telegram Admin Notifications
Administrators receive Telegram notifications when:
- A new customer lead is created.
- An existing lead receives meaningful new information.

The system avoids notifying administrators for ordinary messages and repeated information.

### 5. Administration Dashboard
A responsive web dashboard for managing and monitoring the support system.

The dashboard is designed to provide:

- Overview and business statistics.
- Customer lead management.
- Lead details and status updates.
- Customer conversation inspection.
- System health monitoring.
- Application settings.
- Administrator account management.

### 6. System Monitoring
Monitor the important services used by the application:

- Telegram Bot API.
- Groq AI.
- MongoDB.
- Application service.

### 7. Responsive Interface
The administration interface is designed for:

- Desktop computers.
- Tablets.
- Mobile devices.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Web application and dashboard |
| React | User interface |
| JavaScript | Application development |
| Tailwind CSS | Styling and responsive design |
| Node.js | Telegram bot runtime |
| Telegraf | Telegram Bot API integration |
| Groq API | AI response generation and lead extraction |
| MongoDB Atlas | Database |
| Mongoose | MongoDB data modeling |

---

## 🏗️ System Architecture

The platform consists of two main interfaces connected to shared business services and database storage.

```text
                CUSTOMERS
                    |
                    v
              TELEGRAM BOT
                    |
                    v
             GROQ AI SERVICE
                    |
          +---------+---------+
          |                   |
          v                   v
   CUSTOMER SUPPORT      LEAD EXTRACTION
          |                   |
          v                   v
   AI RESPONSE          MONGODB LEADS
          |                   |
          v                   v
   CONVERSATION          ADMIN TELEGRAM
     STORAGE              NOTIFICATIONS
          |
          v
   MONGODB DATABASE
          |
          v
    ADMIN DASHBOARD
          |
    +-----+----------------+
    |          |           |
  OVERVIEW    LEADS    CONVERSATIONS
    |          |           |
    +----------+-----------+
               |
          SYSTEM STATUS
```

The Telegram bot handles customer-facing interactions, while the dashboard provides administrative visibility and management.

---

## 📁 Project Structure

```text
gadaa-ai-support/
│
├── public/
│
├── scripts/
│   └── bot.js
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── dashboard/
│   │   ├── login/
│   │   ├── globals.css
│   │   └── layout.jsx
│   │
│   ├── components/
│   │
│   ├── data/
│   │   └── business.js
│   │
│   ├── lib/
│   │   ├── ai.js
│   │   ├── lead.js
│   │   ├── mongodb.js
│   │   └── response.js
│   │
│   └── models/
│       ├── Conversation.js
│       └── Lead.js
│
├── .env.local
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

*The structure above describes the main application areas. Additional files and models may be added as implementation evolves.*

---

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- MongoDB Atlas account
- Telegram account
- Groq API account

### 1. Clone the repository

```bash
git clone https://github.com/bedaso-soft/gadaa-ai-support.git
```

### 2. Enter the project directory

```bash
cd gadaa-ai-support
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a file named `.env.local` in the project root.

Add the following variables:

```env
# Telegram Configuration
TELEGRAM_BOT_TOKEN=your_telegram_bot_token

# Groq AI Configuration
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b

# MongoDB Configuration
MONGODB_URI=your_mongodb_connection_string

# Administrator Notifications
ADMIN_TELEGRAM_CHAT_ID=your_admin_chat_id
```

Replace the example values with your actual credentials.

**Security:** Never commit `.env.local` or share your API keys, Telegram token or database connection string publicly.

---

## ▶️ Running the Application

The web application and Telegram bot run as separate processes during local development.

### 1. Start the Next.js application

Open a terminal:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 2. Start the Telegram bot

Open another terminal in the project directory:

```bash
node --env-file=.env.local scripts/bot.js
```

The bot should display:

```text
Gadaa AI Support is running...
```

Now you can interact with the Telegram bot.

---

## 🧪 Testing

Run the available project checks:

### Build the application

```bash
npm run build
```

### Run linting

```bash
npm run lint
```

Additional database, Telegram and lead-collection tests may be run using the corresponding scripts in `scripts/`.

---

## 🔐 Security

The project follows these security principles:

- API keys and credentials are stored in environment variables.
- Database operations are performed server-side.
- Customer messages are treated as untrusted input.
- AI responses follow business-specific instructions.
- The assistant must not claim that an action was completed unless the application actually performed it.
- Administrative routes and operations must require authentication and appropriate authorization.
- Sensitive credentials must never be exposed to dashboard users.

---

## 📌 Current Development Scope

Gadaa AI Support focuses on four main responsibilities:

1. Customer support through Telegram.
2. Persistent customer conversations.
3. Automatic lead collection.
4. Administrator notifications and dashboard management.

The project prioritizes a small, practical system that performs its core responsibilities reliably.

Future development includes full conversation archiving, expanded multi-administrator management, improved system monitoring and production deployment.

---

## 🚀 Future Improvements

Potential future enhancements include:

- Advanced administrator permissions.
- Complete conversation archiving and search.
- Improved customer profile management.
- More detailed reporting.
- Additional customer communication channels.
- Improved automation and integrations.

These improvements will be introduced based on actual operational requirements.

---

## 👨‍💻 Developed By

**Gadaa Digital Solutions**

AI-powered customer support and digital solutions for businesses and organizations.

GitHub: https://github.com/bedaso-soft

Telegram: https://t.me/GadaaDigitalSupportBot

---

## 📄 License

This project is currently maintained as a Gadaa Digital Solutions project. No open-source license has been specified.