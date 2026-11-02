import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@workspace/api-client-react": path.resolve(__dirname, "./src/services/api/index.ts"),
    },
    dedupe: ["react", "react-dom"],
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    port: 24564,
    host: "0.0.0.0",
    proxy: {
      "/api/vision": {
        target: process.env.VITE_FASTAPI_URL || "http://localhost:8000",
        changeOrigin: true,
      },
      "/ws": {
        target: process.env.VITE_FASTAPI_WS_URL || "ws://localhost:8000",
        ws: true,
        changeOrigin: true,
      },
      "/api": {
        target: process.env.VITE_NODE_API_URL || "http://localhost:8085",
        changeOrigin: true,
      },
    },
  },
});
