import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { readdirSync, readFileSync } from "node:fs";

const site = "https://gkos.dev";

// The blog posts are rendered on demand, so the sitemap integration does not see them.
// A post's address is its file name, and a draft is left out.
const blogFolder = new URL("./src/content/blog/", import.meta.url);
const blogPostPages = readdirSync(blogFolder)
  .filter((name) => name.endsWith(".mdx"))
  .filter((name) => !/^draft:\s*true\s*$/m.test(readFileSync(new URL(name, blogFolder), "utf8")))
  .map((name) => `${site}/blog/${name.replace(/\.mdx$/, "")}`);

// Heading autolink config: add a `.heading-anchor` child to each heading
// so it picks up our CSS for hover-reveal + # icon.
const autolinkOptions = {
  behavior: "append",
  properties: {
    className: ["heading-anchor"],
    ariaLabel: "Link to this section",
  },
  content: {
    type: "element",
    tagName: "span",
    properties: { className: ["heading-anchor-icon"] },
    children: [{ type: "text", value: "#" }],
  },
};

export default defineConfig({
  site,
  output: "server",
  // An address that ends in a slash is sent to the one without it. Without this, the pages
  // that are left out of the cache below answered 404 when the address ended in a slash.
  trailingSlash: "never",
  // Astro 6's whitespace handling. Astro 7's default ('jsx') drops the space between a word
  // and an inline element, as in "write to me at <a>...".
  compressHTML: true,
  adapter: vercel({
    imageService: true,
    // Pages are rendered once and then served from Vercel's cache for up to an hour,
    // instead of rendering on every request. A deploy starts a fresh cache. The hour
    // keeps the parts that use today's date current (the month on the home page's
    // calendar, the year in the footer).
    isr: {
      expiration: 3600,
      // These stay on demand, because they read the query string (which a cached render
      // does not see), show live data or the time on every request, or must answer
      // every request on their own.
      exclude: [
        "/blog", // ?category= filters, and a tagline picked per request
        "/stats", // the community wall's message count, read live
        "/changelog", // "3 days ago" labels, counted from the request's time
        "/rss.xml",
        "/explore-editor",
        /^\/_image/,
        /^\/_server-islands\//,
        /^\/api\//,
        /^\/admin/,
      ],
    },
    // The middleware (the visit counter and the admin guard) runs in front of that cache,
    // so a cached page still counts every view. Prerendered pages would skip it.
    middlewareMode: "edge",
  }),
  redirects: {
    "/blog/the-router-that-finished-my-phd": "/blog/per-patch-loss-coupling",
  },
  vite: {
    server: {
      // Allow ngrok / tunnel hosts so the dev server is reachable from a phone.
      // Safe to leave in: only affects `astro dev`, never the production build.
      allowedHosts: [".ngrok-free.app", ".ngrok.app", ".ngrok.io", ".trycloudflare.com"],
      // Checkouts of other branches live in .worktrees. Without this, a change to any
      // tsconfig.json in there makes the dev server reload everything.
      watch: { ignored: ["**/.worktrees/**"] },
    },
  },
  markdown: {
    // The remark and rehype pipeline (Astro 7's default is Sätteri). MDX inherits it.
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [
        rehypeSlug,
        [rehypeAutolinkHeadings, autolinkOptions],
        rehypeKatex,
      ],
    }),
  },
  integrations: [
    mdx(),
    sitemap({
      // The admin pages and the map editor only exist in `astro dev`. On the live site
      // they answer 404, so they do not belong in the sitemap.
      filter: (page) => !/^\/(admin|explore-editor)(\/|$)/.test(new URL(page).pathname),
      customPages: blogPostPages,
      // Every page answers without a trailing slash, and the stats and changelog pages
      // answer only without one, so that is the form the sitemap lists.
      serialize(item) {
        const url = new URL(item.url);
        if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/$/, "");
        return { ...item, url: url.href };
      },
    }),
    react(),
  ],
});
