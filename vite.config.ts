import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const base = process.env.BASE_PATH || "/";

export default defineConfig({
  nitro: false,
  vite: { base },
  tanstackStart: { spa: { enabled: true, maskPath: base + "?q=&category=&tab=all&page=1&view=grid", prerender: { outputPath: "/index.html", crawlLinks: false } } },
});
