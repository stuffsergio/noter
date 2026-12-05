import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
    },
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    include: ["lenis", "lenis/react"],
  },
  server: {
    host: true,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        ws: true,
      },
      "/collaboration": {
        target: "http://127.0.0.1:1234",
        ws: true,
      },
    },
  },
});
