import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const target = "http://127.0.0.1:8025";
const proxy = {
  "/api/v1/": { target, changeOrigin: true, timeout: 300000 },
  "^/backend-root$": { target, changeOrigin: true, rewrite: () => "/" },
};
const scanLog: Plugin = {
  name: "medrag-scan-time",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const route = req.url?.split("?")[0];
      if (req.method === "POST" && (route === "/api/v1/prescriptions/upload" || route === "/api/v1/packaging/upload")) {
        const start = Date.now();
        console.log("[scan]", route, "received");
        res.once("close", () => console.log("[scan]", route,
          res.writableFinished ? res.statusCode : "disconnected", Date.now() - start, "ms"));
      }
      next();
    });
  },
};
export default defineConfig({
  plugins: [react(), scanLog],
  server: { host: "127.0.0.1", port: 5173, strictPort: true, proxy },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true, proxy },
});
