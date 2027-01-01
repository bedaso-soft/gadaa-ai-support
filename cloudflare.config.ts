import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "gadaa-ai-support",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-29",

    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },

    env: {
      ASSETS: bindings.assets(),

      // Application settings
     APP_URL: bindings.text("https://gadaa-ai-support.bedasodersu2.workers.dev"),      EMAIL_FROM: bindings.text(""),
      GOOGLE_CLIENT_ID: bindings.text(""),
      GROQ_MODEL: bindings.text("openai/gpt-oss-20b"),

      // Secrets
      ADMIN_TELEGRAM_CHAT_ID: bindings.secret(),
      GROQ_API_KEY: bindings.secret(),
      MONGODB_URI: bindings.secret(),
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      TELEGRAM_WEBHOOK_SECRET: bindings.secret(),
    },
  }),
});

