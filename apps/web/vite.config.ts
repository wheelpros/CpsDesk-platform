import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { firstVisitLimit } from "./vite/first-visit-limit";

const API_TARGET = process.env.API_TARGET ?? "http://127.0.0.1:3100";

export default defineConfig({
  plugins: [react(), tailwindcss(), firstVisitLimit()],
  // Two dev servers started together must not share one cache of prepared dependencies.
  cacheDir: process.env.VITE_CACHE_DIR,
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // Loaded on demand, so the dev server would otherwise find it late and reload the page under the reader.
  optimizeDeps: { include: ["pdfjs-dist", "react-dropzone"] },
  // The production CSP refuses data: fonts, so even the tiny subset files stay files.
  build: { assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined) },
  server: {
    port: 5173,
    // Each agency is its own subdomain: acme.cpsdesk.localhost:5173
    allowedHosts: [".cpsdesk.localhost"],
    // The Host header passes through unchanged, so the API resolves the same agency.
    proxy: { "/api": { target: API_TARGET } },
  },
  test: {
    environment: "jsdom",
    include: ["{src,vite}/**/*.test.{ts,tsx}"],
  },
});
