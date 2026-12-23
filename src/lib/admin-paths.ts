/**
 * Which addresses exist only in `astro dev`.
 *
 * Every admin page and admin endpoint does, except the page behind the "Hide this comment"
 * links in the notification emails. That one has to work on the live site, and it accepts
 * only a link signed for one comment, note or reaction (see admin-tokens.ts).
 *
 * The exception is one exact address. Anything under it or beside it stays blocked.
 */
const LIVE_ADMIN_PATHS: ReadonlySet<string> = new Set(["/api/admin/hide"]);

export function isDevOnlyPath(path: string): boolean {
  const isAdmin = path.startsWith("/admin") || path.startsWith("/api/admin");
  return isAdmin && !LIVE_ADMIN_PATHS.has(path);
}
