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

function handleHealthRequest(request) {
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
    contactMode: "formspree",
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
 * Cloudflare Worker entrypoint serving Vite Static Assets (`env.ASSETS`) and health checks.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return handleHealthRequest(request);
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
