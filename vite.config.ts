import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { GET as reminder } from "./api/reminder";
import { pages } from "./src/lib/seo";
import { renderHome, renderPage, robots, sitemap } from "./src/lib/static-page";
import type { BuiltInConfession } from "./src/lib/types";

/** Vercel runs what's in api/. This does the same for `pnpm dev` and `pnpm preview`. */
const serveApi = ({ middlewares }: { middlewares: Connect.Server }) => {
  middlewares.use("/api/reminder", async (req, res) => {
    const response = reminder(new Request(new URL(req.url ?? "", "http://localhost")));
    res.statusCode = response.status;
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.end(await response.text());
  });
};

/**
 * Writes each page search engines should find as its own HTML file, with its passages
 * in it, plus the sitemap. vercel.json's cleanUrls serves explore/healing.html at
 * /explore/healing. Everything else still gets index.html, and the app.
 */
const staticPages = (): Plugin => ({
  name: "static-pages",
  apply: "build",
  writeBundle({ dir = "dist" }, bundle) {
    const index = bundle["index.html"];
    if (index?.type !== "asset") throw new Error("index.html wasn't built");
    const shell = String(index.source);
    const verses: BuiltInConfession[] = JSON.parse(
      readFileSync(path.resolve(import.meta.dirname, "src/lib/verses.json"), "utf8")
    );
    const list = pages(verses);
    for (const page of list) {
      const file = path.join(dir, `${page.path}.html`);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, renderPage(shell, page));
    }
    writeFileSync(path.join(dir, "index.html"), renderHome(shell));
    writeFileSync(path.join(dir, "sitemap.xml"), sitemap(list));
    writeFileSync(path.join(dir, "robots.txt"), robots());
  },
});

/** Names this build, so that the app can tell when it has been updated. */
const builtAt = new Date().toISOString();

export default defineConfig({
  define: {
    __BUILD__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA ?? builtAt),
    __BUILT_AT__: JSON.stringify(builtAt),
  },
  server: { port: 8080 },
  plugins: [
    react(),
    { name: "api", configureServer: serveApi, configurePreviewServer: serveApi },
    staticPages(),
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
        background_color: "#ffffff",
        theme_color: "#ffffff",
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
          { name: "Read the Bible", url: "/bible" },
          { name: "Explore", url: "/explore" },
          { name: "Your confessions", url: "/profile?show=written" },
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
            label: "Today's confession, and the last week",
          },
        ],
      },
      workbox: {
        // Only the app's own page: the ones written for search engines are for the first visit.
        globPatterns: ["**/*.{js,css,svg,woff2}", "index.html"],
        // The browser fetches these alphabets only if someone writes in them.
        globIgnores: [
          "**/*{cyrillic,greek}*",
          "**/{anton,cormorant-garamond,dancing-script,josefin-sans,playfair-display,mynerve}-*.woff2",
          // Only for someone who chooses one in Settings.
          "**/{atkinson-hyperlegible-next,lexend,opendyslexic}-*.woff2",
        ],
        // Pictures and the fonts on them are kept once they've been seen.
        runtimeCaching: [
          {
            urlPattern: /\/(bsb|kjv|web|study)\/.+\.json$/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "bible" },
          },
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
