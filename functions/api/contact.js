import { getRequestClientIp, processContactSubmission } from "../../server/contactCore.js";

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

/**
 * Cloudflare Pages Function for POST /api/contact.
 * Uses context.env for RESEND_API_KEY, CONTACT_FROM_EMAIL, and CONTACT_TO_EMAIL.
 */
export async function onRequest({ request, env }) {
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
