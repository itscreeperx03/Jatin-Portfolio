import fs from "node:fs";
import path from "node:path";
import {
  getRequestClientIp,
  processContactSubmission,
  resetRateLimiter,
  validateContactPayload,
} from "./contactCore.js";

export {
  processContactSubmission,
  resetRateLimiter,
  validateContactPayload,
};

const DEFAULT_LOCAL_DB_PATH = path.join(process.cwd(), ".vite", "contact-messages.json");

/** Loads optional `.env` key-value pairs into process.env without overwriting existing vars. */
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

/**
 * Lightweight local D1-compatible adapter for `npm run dev` / `npm start` testing
 * outside Wrangler. Stores submitted rows as JSON records matching D1 columns.
 */
export function createLocalFileD1(dbFilePath = DEFAULT_LOCAL_DB_PATH) {
  const readRows = () => {
    try {
      if (!fs.existsSync(dbFilePath)) return [];
      const parsed = JSON.parse(fs.readFileSync(dbFilePath, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  return {
    prepare(sql) {
      if (!/INSERT\s+INTO\s+contact_messages/i.test(sql)) {
        throw new Error(`Unsupported local D1 query: ${sql}`);
      }
      let bound = [];
      const runner = {
        bind(...params) {
          bound = params;
          return runner;
        },
        async run() {
          const [name, email, subject, message, submitted_at] = bound;
          const rows = readRows();
          const nextId = rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
          rows.push({ id: nextId, name, email, subject, message, submitted_at });
          fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
          fs.writeFileSync(dbFilePath, JSON.stringify(rows, null, 2));
          return {
            success: true,
            meta: { last_row_id: nextId, changes: 1 },
          };
        },
      };
      return runner;
    },
  };
}

export function readLocalStoredMessages(dbFilePath = DEFAULT_LOCAL_DB_PATH) {
  try {
    if (!fs.existsSync(dbFilePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(dbFilePath, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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

  const db = "db" in options ? options.db : createLocalFileD1();
  const result = await processContactSubmission(body, {
    clientIp: getClientIp(req),
    db,
    ...(options.now !== undefined ? { now: options.now } : {}),
  });
  sendJson(res, result.status, result.body);
}
