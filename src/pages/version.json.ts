import type { APIRoute } from "astro";

// Written once per build. It names the commit this copy of the site was built from, so
// scripts/check-live.mjs can wait until a new version is the one that visitors get.
export const prerender = true;

export const GET: APIRoute = () =>
  Response.json({ commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null });
