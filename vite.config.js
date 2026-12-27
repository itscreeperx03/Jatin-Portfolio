import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { handleContactHttp, loadLocalEnv, sendJson } from "./server/contactService.js";

function attachApiMiddleware(middlewares) {
  loadLocalEnv();
  middlewares.use("/api/contact", (req, res) => {
    void handleContactHttp(req, res);
  });
  middlewares.use("/api/health", (req, res) => {
    sendJson(res, 200, {
      status: "ok",
      runtime: "vite",
      emailConfigured: Boolean((process.env.RESEND_API_KEY || "").trim()),
    });
  });
}

function contactApiPlugin() {
  return {
    name: "portfolio-contact-api",
    configureServer(server) {
      attachApiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachApiMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [react(), contactApiPlugin()],
  build: {
    outDir: "dist",
    assetsDir: "assets",
    target: "es2020",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/")
          ) {
            return "vendor-react";
          }
          if (id.includes("node_modules/framer-motion")) {
            return "vendor-motion";
          }
          return undefined;
        },
      },
    },
  },
});
