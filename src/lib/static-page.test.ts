import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { renderHome, renderPage, robots, sitemap } from "./static-page";
import type { Page } from "./seo";

const shell = readFileSync(new URL("../../index.html", import.meta.url), "utf8");

const page: Page = {
  path: "/explore/feeling/anxious",
  title: "Bible verses for when you feel anxious",
  description: "Verses & confessions",
  heading: "When you feel anxious",
  intro: "Say these out loud.",
  passages: [
    {
      id: "x",
      text: 'He said, "Peace" <be still>',
      scripture: "Mark 4:39",
      category: "peace",
      moods: ["anxious"],
    },
  ],
};

it("names the page, describes it, and gives its one address", () => {
  const html = renderPage(shell, page);
  expect(html).toContain(
    "<title>Bible verses for when you feel anxious | Practical Faith</title>"
  );
  expect(html).toContain('<meta name="description" content="Verses &amp; confessions" />');
  expect(html).toContain(
    '<meta property="og:url" content="https://faith.mitolu.dev/explore/feeling/anxious" />'
  );
  expect(html).toContain(
    '<link rel="canonical" href="https://faith.mitolu.dev/explore/feeling/anxious" />'
  );
  expect(html.match(/<title>/g)).toHaveLength(1);
});

it("puts the passages in the page, safely", () => {
  const html = renderPage(shell, page);
  expect(html).toContain("<h1>When you feel anxious</h1>");
  expect(html).toContain("He said, &quot;Peace&quot; &lt;be still&gt;");
  expect(html).toContain("<cite>Confession from Mark 4:39</cite>");
  expect(html).toContain('<a href="/explore/feeling/fearful">');
  expect(html).not.toContain('<a href="/explore/feeling/anxious">');
});

it("sends a page with no heading as the app alone", () => {
  const html = renderPage(shell, { path: "/privacy", title: "Privacy", description: "Ours" });
  expect(html).toContain('<div id="root"></div>');
  expect(html).toContain('<link rel="canonical" href="https://faith.mitolu.dev/privacy" />');
});

it("fails the build if index.html changes shape", () => {
  expect(() => renderPage("<html><head></head></html>", page)).toThrow(/title/);
});

it("gives the home page its address", () => {
  expect(renderHome(shell)).toContain('<link rel="canonical" href="https://faith.mitolu.dev/" />');
});

it("lists the home page and every page in the sitemap", () => {
  const xml = sitemap([page]);
  expect(xml).toContain("<loc>https://faith.mitolu.dev/</loc>");
  expect(xml).toContain("<loc>https://faith.mitolu.dev/explore/feeling/anxious</loc>");
  expect(robots()).toContain("Sitemap: https://faith.mitolu.dev/sitemap.xml");
});

// With cleanUrls, Vercel serves index.html at / and has nothing at /index.html.
it("sends every other address to the app, where Vercel serves it", () => {
  const { cleanUrls, rewrites } = JSON.parse(
    readFileSync(new URL("../../vercel.json", import.meta.url), "utf8")
  );
  expect(cleanUrls).toBe(true);
  expect(rewrites.map((r: { destination: string }) => r.destination)).toEqual(["/"]);
});
