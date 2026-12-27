import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleContactHttp, loadLocalEnv } from "./server/contactService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, "dist");

loadLocalEnv(__dirname);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

function serveStaticFile(reqPath, res) {
  const cleanPath = reqPath.split("?")[0];
  const relative = cleanPath === "/" ? "index.html" : cleanPath.replace(/^\/+/, "");
  const resolved = path.resolve(DIST_DIR, relative);

  if (!resolved.startsWith(DIST_DIR)) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  let target = resolved;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    target = path.join(DIST_DIR, "index.html");
  }

  if (!fs.existsSync(target)) {
    res.statusCode = 404;
    res.end("Build output not found. Run npm run build first.");
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.statusCode = 200;
  res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
  fs.createReadStream(target).pipe(res);
}

const PORT = Number(process.env.PORT || 3000);

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/contact") {
    await handleContactHttp(req, res);
    return;
  }

  if (urlPath === "/api/health") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        status: "ok",
        emailConfigured: Boolean((process.env.RESEND_API_KEY || "").trim()),
      }),
    );
    return;
  }

  serveStaticFile(req.url || "/", res);
});

server.listen(PORT, () => {
  const configured = Boolean((process.env.RESEND_API_KEY || "").trim());
  console.log(
    `Portfolio server running on http://localhost:${PORT} [email: ${configured ? "configured" : "missing RESEND_API_KEY"}]`,
  );
});
