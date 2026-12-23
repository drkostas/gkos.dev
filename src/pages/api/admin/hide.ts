/**
 * Moderation from a notification email. Each email carries a signed link, for example
 * https://gkos.dev/api/admin/hide?kind=comment&id=<uuid>&t=<hmac>.
 *
 * Opening the link (GET) changes nothing. It shows a page with one button, because mail
 * programs and link scanners open links by themselves. The button (POST) does the work.
 *
 * For comments + wall_messages: sets hidden = true (soft-delete; row still in
 * the table for audit / restore).
 *
 * For reactions: deletes the row outright (no hidden column on that table).
 *
 * Auth: HMAC-SHA256 over `${kind}:${id}` using ADMIN_TOKEN_SECRET, first 16
 * hex chars, checked on the GET and again on the POST. Without the secret set,
 * the endpoint rejects all requests.
 *
 * Public, but only the email pipeline can make a valid link. Anyone with the link
 * can hide the one row it points at, and nothing else.
 */

import type { APIRoute } from "astro";
import { verifyAdminToken, type AdminAction } from "@/lib/admin-tokens";
import {
  deleteReactionById,
  hideCommentById,
  hideWallMessageById,
} from "@/lib/supabase";

export const prerender = false;

const KINDS: readonly AdminAction[] = ["comment", "wall", "reaction"] as const;

function isKind(s: string): s is AdminAction {
  return (KINDS as readonly string[]).includes(s);
}

function html(title: string, body: string, status = 200): Response {
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title} · gkos.dev</title>
  <meta name="robots" content="noindex">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 32rem; margin: 6rem auto; padding: 0 1.5rem; color: #1f2937; line-height: 1.5; }
    h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
    p { color: #4b5563; margin: 0.25rem 0; }
    a { color: #4f46e5; }
    .ok { color: #047857; }
    .err { color: #b91c1c; }
    button { font: inherit; margin-top: 1rem; padding: 0.6rem 1.25rem; border: 0; border-radius: 0.5rem; background: #b91c1c; color: #fff; cursor: pointer; }
  </style>
</head>
<body>
  ${body}
  <p style="margin-top: 2rem;"><a href="https://gkos.dev/stats">← back to stats</a></p>
</body>
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        // The address holds the token, so no cache keeps the page and no other site is told it.
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "same-origin",
        "X-Frame-Options": "DENY",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}

const WORDS: Record<AdminAction, { ask: string; note: string; button: string; done: string; failed: string }> = {
  comment: {
    ask: "Hide this comment?",
    note: "It will not show on the site anymore. It stays in the database, so it can return.",
    button: "Hide the comment",
    done: "Comment hidden",
    failed: "Couldn't hide that comment",
  },
  wall: {
    ask: "Hide this wall message?",
    note: "It will not show on the site anymore. It stays in the database, so it can return.",
    button: "Hide the message",
    done: "Wall message hidden",
    failed: "Couldn't hide that wall message",
  },
  reaction: {
    ask: "Delete this reaction?",
    note: "The reaction is removed for good.",
    button: "Delete the reaction",
    done: "Reaction deleted",
    failed: "Couldn't delete that reaction",
  },
};

/** The row a signed link points at, or the page that says why the link is refused. */
function readLink(url: URL): { kind: AdminAction; id: string } | Response {
  const kind = url.searchParams.get("kind") ?? "";
  const id = url.searchParams.get("id") ?? "";
  const token = url.searchParams.get("t") ?? "";

  if (!isKind(kind)) {
    return html("Invalid", `<h1 class="err">Invalid kind</h1>`, 400);
  }
  if (!/^[0-9a-zA-Z-]{8,40}$/.test(id)) {
    return html("Invalid", `<h1 class="err">Invalid id</h1>`, 400);
  }
  if (!verifyAdminToken(kind, id, token)) {
    return html("Forbidden", `<h1 class="err">Bad or missing token</h1>`, 403);
  }
  return { kind, id };
}

export const GET: APIRoute = ({ url }) => {
  const link = readLink(url);
  if (link instanceof Response) return link;
  const words = WORDS[link.kind];
  // With no action, the form posts to this same address, which carries the token.
  return html(
    words.ask,
    `<h1>${words.ask}</h1><p>${words.note}</p><form method="post"><button type="submit">${words.button}</button></form>`,
  );
};

export const POST: APIRoute = async ({ url }) => {
  const link = readLink(url);
  if (link instanceof Response) return link;
  const { kind, id } = link;
  const words = WORDS[kind];
  const act = { comment: hideCommentById, wall: hideWallMessageById, reaction: deleteReactionById }[kind];

  if (!(await act(id))) {
    return html("Error", `<h1 class="err">${words.failed}</h1><p>Check the server logs.</p>`, 500);
  }
  return html(
    words.done,
    `<h1 class="ok">${words.done}</h1><p>It won't show on the site anymore.</p><p style="font-size: 0.85rem; color: #6b7280; font-family: ui-monospace, monospace;">${kind} · ${id}</p>`,
  );
};
