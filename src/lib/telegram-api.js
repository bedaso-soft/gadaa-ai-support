const TELEGRAM_API_BASE = "https://api.telegram.org";
const TELEGRAM_MAX_TEXT_LENGTH = 4096;

function getBotToken() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is missing.");
  }
  return token;
}

function splitTelegramText(text, maxLength = TELEGRAM_MAX_TEXT_LENGTH) {
  const content = String(text || "").trim();
  if (!content) return [];
  if (content.length <= maxLength) return [content];

  const chunks = [];
  let remaining = content;

  while (remaining.length > maxLength) {
    let splitAt = remaining.lastIndexOf("\n", maxLength);
    if (splitAt < maxLength * 0.5) {
      splitAt = remaining.lastIndexOf(" ", maxLength);
    }
    if (splitAt < maxLength * 0.5) {
      splitAt = maxLength;
    }

    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }

  return chunks;
}

/**
 * Call a Telegram Bot API method using standard fetch().
 * Safe for Node.js serverless runtimes (Vercel / Next.js).
 * Never logs the bot token or raw URL.
 */
export async function callTelegramApi(method, payload = {}, timeoutMs = 10000) {
  const token = getBotToken();
  const url = `${TELEGRAM_API_BASE}/bot${token}/${method}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.ok) {
    const statusText = `HTTP ${response.status}`;
    const apiDescription = data?.description ? `: ${data.description}` : "";
    throw new Error(`Telegram ${method} failed (${statusText}${apiDescription})`);
  }

  return data.result;
}

export async function sendTelegramMessage(chatId, text, extra = {}) {
  const chunks = splitTelegramText(text);
  let lastResult = null;

  for (const chunk of chunks) {
    lastResult = await callTelegramApi("sendMessage", {
      chat_id: chatId,
      text: chunk,
      ...extra,
    });
  }

  return lastResult;
}

export async function sendTelegramChatAction(chatId, action = "typing") {
  return await callTelegramApi(
    "sendChatAction",
    {
      chat_id: chatId,
      action,
    },
    5000
  );
}
