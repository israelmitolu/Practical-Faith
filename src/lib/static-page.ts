import { sourceOf } from "./types";
import { links, url, type Page } from "./seo";

/*
 * Writes a page out as HTML from the built index.html, for search engines and link previews.
 * It's what shows until the app starts, and the app replaces it. Runs at build time only.
 */

const APP_NAME = "Practical Faith";

const escape = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Replaces exactly one match, so a change to index.html fails the build instead of the page. */
const replaceOnce = (html: string, pattern: RegExp, replacement: string) => {
  const found = html.match(new RegExp(pattern, "g"))?.length ?? 0;
  if (found !== 1) throw new Error(`Expected one ${pattern} in index.html, found ${found}`);
  return html.replace(pattern, () => replacement);
};

const meta = (html: string, attribute: string, name: string, content: string) =>
  replaceOnce(
    html,
    new RegExp(`<meta\\s+${attribute}="${name}"\\s+content="[^"]*"\\s*/?>`),
    `<meta ${attribute}="${name}" content="${escape(content)}" />`
  );

/** Plain, readable, and in the app's colours and type, for the moment before it starts. */
const style = `<style>
  .sent { max-width: 42rem; margin: 0 auto; padding: 8rem 1.25rem 4rem; line-height: 1.6; }
  .sent h1 { font-size: 2rem; font-weight: 600; letter-spacing: -0.022em; line-height: 1.1; margin: 0 0 0.75rem; }
  .sent > p { color: rgb(var(--muted-foreground)); margin: 0 0 2.5rem; }
  .sent ol { list-style: none; padding: 0; margin: 0; }
  .sent li { margin: 0 0 2rem; }
  .sent blockquote { margin: 0; font-family: "Literata Variable", Georgia, serif; font-size: 1.25rem; line-height: 1.45; }
  .sent cite { display: block; margin-top: 0.75rem; font: 0.875rem "Hanken Grotesk Variable", system-ui, sans-serif; color: rgb(var(--muted-foreground)); }
  .sent nav { margin-top: 3rem; }
  .sent nav a { display: inline-block; margin: 0 1rem 0.5rem 0; color: inherit; }
</style>`;

const content = (page: Page) => {
  if (!page.heading) return "";
  const passages = (page.passages ?? [])
    .map(
      (p) =>
        `<li><blockquote><p>${escape(p.text)}</p><cite>${escape(sourceOf(p))}</cite></blockquote></li>`
    )
    .join("");
  const others = links
    .filter((l) => l.path !== page.path)
    .map((l) => `<a href="${l.path}">${escape(l.label)}</a>`)
    .join("");
  return (
    `<main class="sent"><h1>${escape(page.heading)}</h1>` +
    (page.intro ? `<p>${escape(page.intro)}</p>` : "") +
    (passages ? `<ol>${passages}</ol>` : "") +
    `<nav aria-label="More"><a href="/">${APP_NAME}</a>${others}</nav></main>`
  );
};

/** The built index.html, made into this page. */
export const renderPage = (shell: string, page: Page) => {
  const title = `${page.title} | ${APP_NAME}`;
  let html = replaceOnce(shell, /<title>[^<]*<\/title>/, `<title>${escape(title)}</title>`);
  html = meta(html, "name", "description", page.description);
  html = meta(html, "property", "og:url", url(page.path));
  html = meta(html, "property", "og:title", title);
  html = meta(html, "property", "og:description", page.description);
  html = replaceOnce(
    html,
    /<\/head>/,
    `<link rel="canonical" href="${url(page.path)}" />\n${page.heading ? style : ""}</head>`
  );
  return replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${content(page)}</div>`);
};

/** The home page, saying it's the one address for itself. */
export const renderHome = (shell: string) =>
  replaceOnce(shell, /<\/head>/, `<link rel="canonical" href="${url("/")}" />\n</head>`);

export const sitemap = (pages: Page[]) =>
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["/", ...pages.map((p) => p.path)].map((path) => `  <url><loc>${url(path)}</loc></url>`).join("\n")}
</urlset>
`;

export const robots = () => `User-agent: *
Disallow: /review
Disallow: /profile
Disallow: /settings
Disallow: /mine
Disallow: /api/

Sitemap: ${url("/sitemap.xml")}
`;
