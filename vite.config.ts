import path from "node:path";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import type { Connect } from "vite";
import { defineConfig } from "vitest/config";
import { GET as reminder } from "./api/reminder";

/** Vercel runs what's in api/. This does the same for `pnpm dev` and `pnpm preview`. */
const serveApi = ({ middlewares }: { middlewares: Connect.Server }) => {
  middlewares.use("/api/reminder", async (req, res) => {
    const response = reminder(new Request(new URL(req.url ?? "", "http://localhost")));
    res.statusCode = response.status;
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.end(await response.text());
  });
};

export default defineConfig({
  server: { port: 8080 },
  plugins: [
    react(),
    { name: "api", configureServer: serveApi, configurePreviewServer: serveApi },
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
        globIgnores: [
          "**/*{cyrillic,greek}*",
          "**/{anton,cormorant-garamond,dancing-script,josefin-sans,playfair-display}-*.woff2",
        ],
        // Pictures and the fonts on them are kept once they've been seen.
        runtimeCaching: [
          {
            urlPattern: /\/assets\/.+\.(webp|woff2)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "pictures",
              expiration: { maxEntries: 80, purgeOnQuotaError: true },
            },
          },
        ],
        navigateFallbackDenylist: [/^\/_vercel/, /^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  test: { include: ["{src,supabase}/**/*.test.{ts,tsx}"] },
});
