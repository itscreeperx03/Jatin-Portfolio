const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_FORM_FILL_MS = 1500;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

const ipHits = new Map();

function stripControlChars(value) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function sanitizeHeaderValue(value) {
  return stripControlChars(value).replace(/[\r\n]+/g, " ").trim();
}

/** Extracts the visitor IP cleanly from Web Fetch Headers or Node header objects. */
export function getRequestClientIp(headers) {
  if (!headers) return "unknown";

  const readHeader = (name) => {
    if (typeof headers.get === "function") {
      return headers.get(name);
    }
    return headers[name] ?? headers[name.toLowerCase()];
  };

  const cfIp = readHeader("cf-connecting-ip");
  if (typeof cfIp === "string" && cfIp.trim()) {
    return cfIp.trim();
  }

  const forwarded = readHeader("x-forwarded-for");
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }

  return "unknown";
}

function isRateLimited(ip, now = Date.now()) {
  if (ipHits.size > 500) {
    for (const [key, list] of ipHits.entries()) {
      const fresh = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (fresh.length === 0) ipHits.delete(key);
      else ipHits.set(key, fresh);
    }
  }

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

/**
 * Validates and persists a contact submission into Cloudflare D1 (`contact_messages`).
 * Only returns `{ status: 200, body: { ok: true, ... } }` after the INSERT succeeds.
 */
export async function processContactSubmission(
  payload,
  { clientIp = "unknown", db = null, now = Date.now() } = {},
) {
  if (isRateLimited(clientIp, now)) {
    return {
      status: 429,
      body: {
        ok: false,
        code: "RATE_LIMITED",
        error: "Too many messages sent recently. Please wait a few minutes before trying again.",
      },
    };
  }

  const validation = validateContactPayload(payload, now);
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

  if (!db || typeof db.prepare !== "function") {
    return {
      status: 503,
      body: {
        ok: false,
        code: "STORAGE_NOT_CONFIGURED",
        error:
          "Message storage is not configured on the server yet (missing Cloudflare D1 binding DB). Please email itscreeperx03@gmail.com directly.",
      },
    };
  }

  const { name, email, subject, message } = validation.value;
  const submittedAt = new Date(now).toISOString();

  try {
    const stmt = db
      .prepare(
        "INSERT INTO contact_messages (name, email, subject, message, submitted_at) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(name, email, subject, message, submittedAt);

    const insertResult = await stmt.run();

    if (insertResult && insertResult.success === false) {
      return {
        status: 502,
        body: {
          ok: false,
          code: "STORAGE_FAILED",
          error: "Unable to save your message right now. Please try again shortly.",
        },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        id: insertResult?.meta?.last_row_id ?? null,
        submittedAt,
        message: "Your message has been saved.",
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        ok: false,
        code: "STORAGE_ERROR",
        error: "Database error while saving your message. Please try again shortly.",
      },
    };
  }
}
