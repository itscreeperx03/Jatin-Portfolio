import { getRequestClientIp, processContactSubmission } from "../server/contactCore.js";

const MAX_BODY_BYTES = 32 * 1024;

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

async function handleContactRequest(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: "POST, OPTIONS",
        "Cache-Control": "no-store",
      },
    });
  }

  if (request.method !== "POST") {
    return jsonResponse(
      { ok: false, error: "Method not allowed." },
      405,
      { Allow: "POST, OPTIONS" },
    );
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return jsonResponse(
      { ok: false, code: "INVALID_BODY", error: "Payload too large" },
      413,
    );
  }

  let body = {};
  try {
    const raw = await request.text();
    const byteLength = new TextEncoder().encode(raw).byteLength;
    if (byteLength > MAX_BODY_BYTES) {
      return jsonResponse(
        { ok: false, code: "INVALID_BODY", error: "Payload too large" },
        413,
      );
    }
    body = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return jsonResponse(
      { ok: false, code: "INVALID_BODY", error: "Invalid JSON payload" },
      400,
    );
  }

  const result = await processContactSubmission(body, {
    clientIp: getRequestClientIp(request.headers),
    env: env || {},
  });

  return jsonResponse(result.body, result.status);
}

function handleHealthRequest(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse(
      { ok: false, error: "Method not allowed." },
      405,
      { Allow: "GET, HEAD" },
    );
  }

  const payload = {
    status: "ok",
    runtime: "cloudflare-workers",
    emailConfigured: Boolean(String(env?.RESEND_API_KEY || "").trim()),
  };

  if (request.method === "HEAD") {
    return new Response(null, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  return jsonResponse(payload, 200);
}

/**
 * Cloudflare Worker entrypoint with Static Assets binding (`env.ASSETS`).
 * `/api/*` requests execute in the Worker first (`run_worker_first = ["/api/*"]`),
 * while static frontend assets and SPA routes are served via Cloudflare edge assets.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/contact") {
      return handleContactRequest(request, env);
    }

    if (url.pathname === "/api/health") {
      return handleHealthRequest(request, env);
    }

    if (url.pathname.startsWith("/api/")) {
      return jsonResponse(
        { ok: false, code: "NOT_FOUND", error: "API route not found." },
        404,
      );
    }

    if (env?.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not found", { status: 404 });
  },
};
