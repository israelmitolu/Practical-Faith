import path from "node:path";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

export default defineConfig({
  server: { port: 8080 },
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        id: "/",
        name: "Practical Faith",
        short_name: "Practical Faith",
        description: "Daily confessions from scripture, to say out loud.",
        lang: "en",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#f7f8f4",
        theme_color: "#f7f8f4",
        categories: ["lifestyle", "books"],
        icons: [
          { src: "/images/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/images/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/images/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        shortcuts: [
          { name: "Explore", url: "/explore" },
          { name: "Your confessions", url: "/mine" },
        ],
        screenshots: [
          {
            src: "/images/screenshot-phone.png",
            sizes: "824x1678",
            type: "image/png",
            form_factor: "narrow",
            label: "Today's confession",
          },
          {
            src: "/images/screenshot-wide.png",
            sizes: "1280x800",
            type: "image/png",
            form_factor: "wide",
            label: "Explore by mood and category",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,woff2}"],
        // The browser fetches these alphabets only if someone writes in them.
        globIgnores: ["**/*{cyrillic,greek}*"],
        navigateFallbackDenylist: [/^\/_vercel/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  test: { include: ["{src,supabase}/**/*.test.{ts,tsx}"] },
});
