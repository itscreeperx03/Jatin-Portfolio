import fs from "node:fs";
import path from "node:path";

const DEFAULT_TO_EMAIL = "itscreeperx03@gmail.com";
const DEFAULT_FROM_EMAIL = "Portfolio Contact <onboarding@resend.dev>";
const DEFAULT_RESEND_URL = "https://api.resend.com/emails";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_FORM_FILL_MS = 1500;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

const ipHits = new Map();

/** Loads local `.env` key-value pairs into process.env without overwriting existing vars. */
export function loadLocalEnv(rootDir = process.cwd()) {
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripControlChars(value) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function sanitizeHeaderValue(value) {
  return stripControlChars(value).replace(/[\r\n]+/g, " ").trim();
}

export function getClientIp(req) {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function isRateLimited(ip, now = Date.now()) {
  const timestamps = (ipHits.get(ip) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
  return false;
}

export function resetRateLimiter() {
  ipHits.clear();
}

export function validateContactPayload(payload, now = Date.now()) {
  const data = payload && typeof payload === "object" ? payload : {};

  // Honeypot trap
  if (typeof data.website === "string" && data.website.trim().length > 0) {
    return {
      ok: false,
      status: 400,
      code: "SPAM_DETECTED",
      error: "Submission could not be processed.",
    };
  }

  // Too-fast automated submission guard
  const startedAt = Number(data.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0 && now - startedAt < MIN_FORM_FILL_MS) {
    return {
      ok: false,
      status: 400,
      code: "SUBMITTED_TOO_FAST",
      error: "Please take a moment to review your message before sending.",
    };
  }

  const name = sanitizeHeaderValue(data.name);
  const email = sanitizeHeaderValue(data.email);
  const subject = sanitizeHeaderValue(data.subject);
  const message = stripControlChars(data.message).trim();

  const fieldErrors = {};

  if (!name || name.length < 2) {
    fieldErrors.name = "Please enter your name (at least 2 characters).";
  } else if (name.length > 100) {
    fieldErrors.name = "Name must be 100 characters or fewer.";
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 160) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!subject || subject.length < 3) {
    fieldErrors.subject = "Please enter a subject (at least 3 characters).";
  } else if (subject.length > 160) {
    fieldErrors.subject = "Subject must be 160 characters or fewer.";
  }

  if (!message || message.length < 10) {
    fieldErrors.message = "Please enter a message (at least 10 characters).";
  } else if (message.length > 3000) {
    fieldErrors.message = "Message must be 3,000 characters or fewer.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      error: "Please check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    value: { name, email, subject, message },
  };
}

export function buildEmailPayload({ name, email, subject, message }, env = process.env) {
  const toEmail = sanitizeHeaderValue(env.CONTACT_TO_EMAIL || DEFAULT_TO_EMAIL);
  const fromEmail = sanitizeHeaderValue(env.CONTACT_FROM_EMAIL || DEFAULT_FROM_EMAIL);

  const textBody = [
    "New portfolio contact message",
    "-----------------------------",
    `From: ${name} <${email}>`,
    `Subject: ${subject}`,
    "",
    message,
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Inter, system-ui, -apple-system, sans-serif; color: #18171e; line-height: 1.6; max-width: 600px;">
      <h2 style="margin: 0 0 12px; color: #5930ac;">New message from your portfolio</h2>
      <p style="margin: 0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin: 0 0 6px;"><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
      <p style="margin: 0 0 16px;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
      <div style="padding: 16px; border-radius: 10px; background: #f5f3fa; border: 1px solid #e2ceff; white-space: pre-wrap;">${escapeHtml(message)}</div>
    </div>
  `.trim();

  return {
    from: fromEmail,
    to: [toEmail],
    reply_to: email,
    subject: `[Portfolio] ${subject}`,
    text: textBody,
    html: htmlBody,
  };
}

export async function processContactSubmission(
  payload,
  { clientIp = "unknown", env = process.env, fetchImpl = fetch } = {},
) {
  if (isRateLimited(clientIp)) {
    return {
      status: 429,
      body: {
        ok: false,
        code: "RATE_LIMITED",
        error: "Too many messages sent recently. Please wait a few minutes before trying again.",
      },
    };
  }

  const validation = validateContactPayload(payload);
  if (!validation.ok) {
    return {
      status: validation.status,
      body: {
        ok: false,
        code: validation.code,
        error: validation.error,
        ...(validation.fieldErrors ? { fieldErrors: validation.fieldErrors } : {}),
      },
    };
  }

  const apiKey = (env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    return {
      status: 503,
      body: {
        ok: false,
        code: "EMAIL_NOT_CONFIGURED",
        error:
          "Email delivery is not configured on the server yet (missing RESEND_API_KEY). Please email itscreeperx03@gmail.com directly.",
      },
    };
  }

  const apiUrl = (env.RESEND_API_URL || DEFAULT_RESEND_URL).trim();
  const emailPayload = buildEmailPayload(validation.value, env);

  try {
    const upstreamResponse = await fetchImpl(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(emailPayload),
    });

    const upstreamData = await upstreamResponse.json().catch(() => ({}));

    if (!upstreamResponse.ok) {
      return {
        status: upstreamResponse.status >= 500 ? 502 : 400,
        body: {
          ok: false,
          code: "DELIVERY_FAILED",
          error:
            upstreamData?.message ||
            "The email service rejected the delivery request. Please try again later.",
        },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        id: upstreamData?.id || null,
        message: "Your message has been delivered.",
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        ok: false,
        code: "DELIVERY_UNREACHABLE",
        error: "Unable to reach the email delivery service right now. Please try again shortly.",
      },
    };
  }
}

export function readJsonBody(req, maxBytes = 32 * 1024) {
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(req.body);
  }

  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        const err = new Error("Payload too large");
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      raw += chunk;
    });

    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error("Invalid JSON payload");
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on("error", reject);
  });
}

export function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export async function handleContactHttp(req, res, options = {}) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    sendJson(res, 405, { ok: false, error: "Method not allowed." });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, err.statusCode || 400, {
      ok: false,
      code: "INVALID_BODY",
      error: err.message || "Invalid request body.",
    });
    return;
  }

  const result = await processContactSubmission(body, {
    clientIp: getClientIp(req),
    ...options,
  });
  sendJson(res, result.status, result.body);
}
