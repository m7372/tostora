import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  nitro: false,
  vite: { base: process.env.BASE_PATH || "/" },
  tanstackStart: { spa: { enabled: true, maskPath: "/tostora/?q=&category=&tab=all&page=1&view=grid", prerender: { outputPath: "/index.html", crawlLinks: false } } },
});
