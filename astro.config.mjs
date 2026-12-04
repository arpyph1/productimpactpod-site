// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

// Sitemap is hand-rolled at /sitemap-0.xml.ts so it can suppress
// thin entity pages, noindexed format/pagination URLs, and other
// low-value paths the @astrojs/sitemap plugin would auto-include.
//
// Tailwind v3 runs through PostCSS directly. The @astrojs/tailwind
// integration only supports Astro <= 5 and did exactly this (tailwind +
// autoprefixer, base styles not injected — global.css owns @tailwind).
//
// https://astro.build/config
export default defineConfig({
  site: "https://productimpactpod.com",
  output: "static",
  integrations: [react()],
  build: {
    format: "directory",
    inlineStylesheets: "auto",
  },
  // Keep HTML-aware whitespace handling (Astro 7 defaults to "jsx").
  compressHTML: true,
  vite: {
    css: {
      postcss: {
        plugins: [tailwindcss(), autoprefixer()],
      },
    },
    ssr: {
      noExternal: ["@supabase/supabase-js"],
    },
  },
});
