import { defineConfig } from "astro/config";

// SITE_URL / BASE_PATH are set by CI:
//   GitHub Pages project site -> BASE_PATH=/basic_need_resource_guide/
//   Cloud hosting at a domain root / Capacitor app -> BASE_PATH=/
export default defineConfig({
  site: process.env.SITE_URL || "http://localhost:4321",
  base: process.env.BASE_PATH || "/",
  trailingSlash: "always",
  build: { format: "directory" },
  devToolbar: { enabled: false },
  vite: { build: { chunkSizeWarningLimit: 1500 }, worker: { format: "es" } },
});
