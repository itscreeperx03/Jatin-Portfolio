import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { handleContactHttp, loadLocalEnv } from "./server/contactService.js";

function attachContactMiddleware(middlewares) {
  loadLocalEnv();
  middlewares.use("/api/contact", (req, res) => {
    void handleContactHttp(req, res);
  });
}

function contactApiPlugin() {
  return {
    name: "portfolio-contact-api",
    configureServer(server) {
      attachContactMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachContactMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), contactApiPlugin()],
});
