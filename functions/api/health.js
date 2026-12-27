/**
 * Cloudflare Pages Function for GET /api/health.
 * Confirms runtime availability and whether RESEND_API_KEY is configured.
 */
export async function onRequest({ request, env }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(
      JSON.stringify({ ok: false, error: "Method not allowed." }),
      {
        status: 405,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Allow: "GET, HEAD",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const payload = JSON.stringify({
    status: "ok",
    runtime: "cloudflare-pages",
    emailConfigured: Boolean(String(env?.RESEND_API_KEY || "").trim()),
  });

  return new Response(request.method === "HEAD" ? null : payload, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
