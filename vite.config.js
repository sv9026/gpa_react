import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiTarget = process.env.API_PROXY_TARGET || "http://localhost:8080";
const apiTargetHost = new URL(
  /^[a-z][a-z\d+.-]*:\/\//i.test(apiTarget) ? apiTarget : `http://${apiTarget}`,
).host;

export default defineConfig({
  plugins: [react()],
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: true,
        configure(proxy) {
          proxy.on("error", (error, _request, response) => {
            if (!response || response.headersSent || response.destroyed) return;
            response.writeHead(503, { "Content-Type": "application/problem+json" });
            response.end(JSON.stringify({
              title: "API service unavailable",
              status: 503,
              detail: `The API server at ${apiTargetHost} could not be reached (${error.code || "connection error"}). Start the backend service and retry.`,
            }));
          });
        },
      },
    },
  },
});
