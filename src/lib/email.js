export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail({ to, subject, html, text }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    return {
      configured: false,
      sent: false,
      reason: "Email delivery is not configured (missing RESEND_API_KEY or EMAIL_FROM).",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return {
        configured: true,
        sent: false,
        reason: `Email provider returned HTTP ${response.status}.`,
      };
    }

    return {
      configured: true,
      sent: true,
    };
  } catch (error) {
    return {
      configured: true,
      sent: false,
      reason: error.message || "Email delivery request failed.",
    };
  }
}
