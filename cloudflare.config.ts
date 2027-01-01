import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "gadaa-ai-support",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-29",
    compatibilityFlags: ["nodejs_compat"],

    // Match remote Cloudflare Workers observability configuration (camelCase per @cloudflare/config schema).
    // If your Cloudflare dashboard has any of these disabled, set the matching field to false to avoid drift.
    observability: {
      enabled: true,
      redactQueryString: true,
      issues: {
        enabled: true,
      },
      logs: {
        enabled: true,
        invocationLogs: true,
        persist: true,
        headSamplingRate: 1,
      },
      traces: {
        enabled: true,
        persist: true,
        headSamplingRate: 0.1,
      },
    },

    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },

    env: {
      ASSETS: bindings.assets(),

      // Public application configuration
      APP_URL: bindings.text("https://gadaa-ai-support.bedasodersu2.workers.dev"),
      EMAIL_FROM: bindings.text(""),
      GOOGLE_CLIENT_ID: bindings.text(""),
      GROQ_MODEL: bindings.text("openai/gpt-oss-20b"),

      // Required production secrets
      ADMIN_TELEGRAM_CHAT_ID: bindings.secret(),
      GROQ_API_KEY: bindings.secret(),
      MONGODB_URI: bindings.secret(),
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      TELEGRAM_WEBHOOK_SECRET: bindings.secret(),
    },
  }),
});
