#!/usr/bin/env node
/**
 * Checks a deployed copy of the site from the outside.
 *
 * The site serves two kinds of route. Most pages are rendered once and kept in the host's
 * cache. A few are rendered on every request: the blog index, the stats and changelog
 * pages, the feed and every /api route. Those few once shared a single cache entry, so
 * the cached answer of one route (a small JSON body) was served in place of all the
 * others, the blog index and the feed included. No unit test can see that, because it
 * happens in the host's cache and not in this code.
 *
 * This script can see it. It asks for a route whose answer the cache is allowed to keep,
 * then asks for every other route, in both directions, and checks that each one answers
 * with its own content.
 *
 * usage: node scripts/check-live.mjs [base address] [--commit <sha>]
 *        The address is https://gkos.dev when none is given. With --commit the script first
 *        waits, for up to 20 minutes, until that address serves the version built from it.
 * exit:  0 when every check passes, 1 when one fails. Each failure says what it wanted
 *        and what it got.
 */

import { parseArgs } from "node:util";

const { values: options, positionals } = parseArgs({
  options: { commit: { type: "string" } },
  allowPositionals: true,
});
const base = (positionals[0] ?? "https://gkos.dev").replace(/\/$/, "");

// The visit counter only counts requests that accept text/html, and this is not a visit.
const headers = { "user-agent": "check-live/1.0 (the site's own check)", accept: "*/*" };

const html = (title) => ({
  type: "text/html",
  wants: `a page titled "${title}"`,
  ok: (body) => body.includes(`<title>${title}</title>`),
});
const json = (key) => ({
  type: "application/json",
  wants: `JSON with the key "${key}"`,
  ok: (body) => {
    try {
      return Object.hasOwn(JSON.parse(body), key);
    } catch {
      return false;
    }
  },
});
const feed = {
  type: "xml",
  wants: "an RSS feed",
  ok: (body) => body.includes("<rss"),
};

// Rendered on every request. The first one answers with a cache lifetime, so it is the
// one that used to replace the others.
const onDemand = [
  ["/api/stats/views", json("pageViews")],
  ["/blog", html("Blog | Kostas Georgiou")],
  ["/stats", html("Stats | Kostas Georgiou")],
  ["/changelog", html("Site updates | Kostas Georgiou")],
  ["/rss.xml", feed],
  ["/api/stats/github", json("stars")],
  ["/api/stats/pypi", json("packageCount")],
  ["/api/wall/messages", json("messages")],
  ["/api/reactions?post=hello-world", json("counts")],
  ["/blog?category=research", html("Blog | Kostas Georgiou")],
];

// Rendered once and kept in the cache.
const cached = [
  ["/", html("Kostas Georgiou")],
  ["/about", html("About | Kostas Georgiou")],
  ["/projects", html("Projects | Kostas Georgiou")],
  ["/publications", html("Publications | Kostas Georgiou")],
  ["/contact", html("Contact | Kostas Georgiou")],
  ["/blog/hello-world", html("Hello world! | Kostas Georgiou")],
];

const failures = [];
let checked = 0;

async function get(path) {
  const response = await fetch(base + path, { headers, redirect: "manual" });
  return { response, body: await response.text() };
}

async function check(path, want) {
  checked += 1;
  let response, body;
  try {
    ({ response, body } = await get(path));
  } catch (error) {
    failures.push(`${path}: wanted ${want.wants}, and the request failed (${error.message})`);
    return;
  }
  const type = response.headers.get("content-type") ?? "no content type";
  if (response.status !== 200 || !type.includes(want.type) || !want.ok(body)) {
    const start = body.slice(0, 80).replace(/\s+/g, " ");
    failures.push(
      `${path}: wanted ${want.wants}, got status ${response.status}, ${type}, starting "${start}"`,
    );
  }
}

async function checkRedirect(path, target) {
  checked += 1;
  const { response } = await get(path);
  const location = response.headers.get("location") ?? "";
  if (response.status < 300 || response.status > 399 || !location.endsWith(target)) {
    failures.push(
      `${path}: wanted a redirect to ${target}, got status ${response.status} and location "${location}"`,
    );
  }
}

async function checkMissing(path) {
  checked += 1;
  const { response } = await get(path);
  if (response.status !== 404) {
    failures.push(`${path}: wanted status 404 for a page that does not exist, got ${response.status}`);
  }
}

async function checkStatus(path, status) {
  checked += 1;
  const { response } = await get(path);
  if (response.status !== status) failures.push(`${path}: wanted status ${status}, got ${response.status}`);
}

// A link preview reads the page's address from its og:url tag. Each page must name itself
// there, or every shared link points at the home page.
async function checkPreviewAddress(path) {
  checked += 1;
  const { body } = await get(path);
  const address = body.match(/property="og:url" content="([^"]*)"/)?.[1] ?? "no og:url tag";
  if (!address.endsWith(path)) {
    failures.push(`${path}: wanted an og:url that ends with ${path}, got "${address}"`);
  }
}

// The main address and the schema.org block, which search engines read.
async function checkStructuredData(path, type) {
  checked += 1;
  const { body } = await get(path);
  const canonical = body.match(/rel="canonical" href="([^"]*)"/)?.[1] ?? "none";
  const block = body.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)?.[1];
  let found = "none";
  try {
    if (block) found = JSON.parse(block)["@type"];
  } catch {
    found = "a block that is not JSON";
  }
  const wanted = new URL(path, "https://gkos.dev").href.replace(/\/$/, "");
  if (found !== type || canonical !== wanted) {
    failures.push(
      `${path}: wanted ${type} data and the canonical address ${wanted}, got ${found} and ${canonical}`,
    );
  }
}

const listed = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));

// Every address the sitemap lists must answer. The sitemap names the site's public
// address, so each one is requested on the copy being checked.
async function checkSitemap() {
  checked += 1;
  const index = await get("/sitemap-index.xml");
  const maps = listed(index.body);
  if (index.response.status !== 200 || maps.length === 0) {
    failures.push(
      `/sitemap-index.xml: wanted a list of sitemaps, got status ${index.response.status} with ${maps.length} entries`,
    );
    return;
  }
  for (const map of maps) {
    checked += 1;
    const pages = listed((await get(map.pathname)).body);
    if (pages.length === 0) failures.push(`${map.pathname}: wanted a list of pages, got none`);
    for (const page of pages) {
      checked += 1;
      const { response } = await get(page.pathname + page.search);
      if (response.status !== 200) {
        failures.push(`${page.pathname}: listed in the sitemap, and answered status ${response.status}`);
      }
    }
  }
}

// The commit that the copy being checked was built from, or why it cannot be read.
async function liveCommit() {
  try {
    const { response, body } = await get("/version.json");
    if (response.status !== 200) return `status ${response.status} for /version.json`;
    return JSON.parse(body).commit ?? "no commit";
  } catch (error) {
    return `no answer (${error.message})`;
  }
}

// The checks after this run even when the version never arrives, because visitors still get
// the old one.
async function waitForCommit(commit, minutes = 20) {
  checked += 1;
  const start = Date.now();
  let live = await liveCommit();
  while (live !== commit && Date.now() - start < minutes * 60_000) {
    await new Promise((resolve) => setTimeout(resolve, 10_000));
    live = await liveCommit();
  }
  const seconds = Math.round((Date.now() - start) / 1000);
  if (live === commit) console.log(`${base}: serves ${commit} (waited ${seconds} s)`);
  else failures.push(`version: wanted ${commit} to be live within ${minutes} minutes, got ${live}`);
}

if (options.commit) await waitForCommit(options.commit);

// Forwards, then backwards, so whichever answer the cache keeps first, every other route
// is asked for after it.
for (const [path, want] of onDemand) await check(path, want);
for (const [path, want] of [...onDemand].reverse()) await check(path, want);
for (const [path, want] of cached) await check(path, want);
await checkRedirect("/blog/the-router-that-finished-my-phd", "/blog/per-patch-loss-coupling");
await checkMissing("/a-page-that-does-not-exist");
await checkPreviewAddress("/about");
await checkPreviewAddress("/blog/hello-world");
// Every picture that a page names is there. A missing file under /blog is redirected to the
// blog index, so a redirect or a page in place of a picture counts as missing.
const sitemap = (await get("/sitemap-0.xml")).body;
const pictures = new Map();
await Promise.all(
  [...sitemap.matchAll(/<loc>([^<]+)/g)].map(async ([, address]) => {
    const { pathname } = new URL(address);
    const body = (await get(pathname)).body.replaceAll("&quot;", '"').replaceAll("&amp;", "&");
    // A link inside a link is invalid, and the browser takes the two apart, which breaks the
    // scripts of the page.
    checked += 1;
    const nested = body.match(/<a\s(?:(?!<\/a>)[^])*?<a\s[^>]*href="([^"]*)/);
    if (nested) failures.push(`${pathname}: the link to ${nested[1]} is inside another link`);
    for (const [, path] of body.matchAll(/["'(](\/[^/"'()<>\\\s][^"'()<>\\]*\.(?:png|jpe?g|webp|svg|ico|gif))["')?]/gi)) {
      if (!pictures.has(path)) pictures.set(path, pathname);
    }
  }),
);
checked += 1;
if (pictures.size < 20) failures.push(`pictures: found only ${pictures.size} on the site's pages`);
const waiting = [...pictures];
await Promise.all(
  Array.from({ length: 10 }, async () => {
    for (let next = waiting.pop(); next; next = waiting.pop()) {
      const [path, page] = next;
      checked += 1;
      const response = await fetch(base + encodeURI(decodeURI(path)), { method: "HEAD", headers, redirect: "manual" });
      const type = response.headers.get("content-type") ?? "no type";
      if (response.status !== 200 || !type.startsWith("image/")) {
        failures.push(`${path} on ${page}: wanted a picture, got ${response.status} ${type}`);
      }
    }
  }),
);
// An address that ends in a slash is sent to the page.
for (const path of ["/stats", "/changelog", "/blog", "/about"]) {
  checked += 1;
  const { response } = await get(`${path}/`);
  const target = response.headers.get("location");
  const sent = [301, 308].includes(response.status) && new URL(target, base).pathname === path;
  if (!sent) failures.push(`${path}/: wanted a redirect to ${path}, got ${response.status} ${target ?? ""}`);
}

// The hide link of the notification emails answers, and refuses a token that is not signed.
// Every other admin address stays closed.
await checkStatus("/api/admin/hide?kind=comment&id=00000000-0000-4000-8000-000000000000&t=0000000000000000", 403);
for (const path of ["/admin", "/api/admin/list-images", "/api/admin/save-post", "/api/admin/hide/x"]) {
  await checkStatus(path, 404);
}
await checkStructuredData("/", "Person");
await checkStructuredData("/about", "Person");
await checkStructuredData("/blog/hello-world", "BlogPosting");
// Files of the template this site began from. They must stay deleted.
await checkMissing("/braydon_headshot_1.jpeg");
await checkMissing("/connections/Adam%20Wathan.jpeg");
await checkSitemap();

if (failures.length > 0) {
  console.error(`${base}: ${failures.length} of ${checked} checks failed`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
console.log(`${base}: all ${checked} checks passed`);
