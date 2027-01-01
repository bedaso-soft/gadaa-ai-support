import { NextResponse } from "next/server";
import { timingSafeEqualHex } from "@/lib/crypto.js";
import {
  claimTelegramUpdate,
  processTelegramUpdate,
} from "@/lib/telegram-handler.js";
import { incrementBotFailureCount } from "@/lib/settings.js";

export const dynamic = "force-dynamic";

/**
 * Lightweight endpoint check (never reveals secrets or internal config).
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "Gadaa AI Support Telegram Webhook",
  });
}

/**
 * Receive and process Telegram webhook updates on Cloudflare Workers / Next.js.
 */
export async function POST(request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expectedSecret) {
    console.error("TELEGRAM_WEBHOOK_SECRET is not configured.");
    return NextResponse.json(
      { ok: false, error: "Webhook secret is not configured." },
      { status: 503 }
    );
  }

  const providedSecret =
    request.headers.get("x-telegram-bot-api-secret-token") || "";

  if (!timingSafeEqualHex(providedSecret, expectedSecret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized webhook request." },
      { status: 401 }
    );
  }

  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.error("TELEGRAM_BOT_TOKEN is not configured.");
    return NextResponse.json(
      { ok: false, error: "Bot token is not configured." },
      { status: 503 }
    );
  }

  let update;
  try {
    update = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (!update || typeof update !== "object" || Array.isArray(update)) {
    return NextResponse.json(
      { ok: false, error: "Invalid Telegram update object." },
      { status: 400 }
    );
  }

  // Deduplicate repeated Telegram webhook deliveries by update_id.
  const dedupe = await claimTelegramUpdate(update);
  if (dedupe.duplicate) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    const result = await processTelegramUpdate(update, { mode: "webhook" });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Webhook update processing failed:", error.message);
    await incrementBotFailureCount(error.message);
    // Return 200 after logging so Telegram does not repeatedly redeliver a failing update.
    return NextResponse.json({
      ok: true,
      handled: false,
      error: "processing_failed",
    });
  }
}
