import fs from "node:fs";
import path from "node:path";
import {
  buildEmailPayload,
  getRequestClientIp,
  processContactSubmission,
  resetRateLimiter,
  validateContactPayload,
} from "./contactCore.js";

export {
  buildEmailPayload,
  processContactSubmission,
  resetRateLimiter,
  validateContactPayload,
};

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

export function getClientIp(req) {
  const ip = getRequestClientIp(req.headers);
  if (ip !== "unknown") return ip;
  return req.socket?.remoteAddress || "unknown";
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
    env: process.env,
    ...options,
  });
  sendJson(res, result.status, result.body);
}
