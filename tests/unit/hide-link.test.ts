import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  hideCommentById: vi.fn(async () => true),
  hideWallMessageById: vi.fn(async () => true),
  deleteReactionById: vi.fn(async () => true),
}));
vi.mock("@/lib/supabase", () => db);

import { isDevOnlyPath } from "@/lib/admin-paths";
import { hideUrl, type AdminAction } from "@/lib/admin-tokens";
import { GET, POST } from "@/pages/api/admin/hide";

const ID = "0d0e0f10-1111-4222-8333-444455556666";
const call = async (route: typeof GET, address: string): Promise<Response> =>
  (await route({ url: new URL(address) } as Parameters<typeof GET>[0])) as Response;
const signed = (kind: AdminAction, id = ID) => hideUrl(kind, id) as string;
const nothingChanged = () =>
  Object.values(db).forEach((action) => expect(action).not.toHaveBeenCalled());

beforeEach(() => {
  vi.stubEnv("ADMIN_TOKEN_SECRET", "a-secret-for-this-test");
  vi.clearAllMocks();
});

describe("the admin filter on the live site", () => {
  it("lets the hide link through, and only that exact address", () => {
    expect(isDevOnlyPath("/api/admin/hide")).toBe(false);
    for (const path of [
      "/admin",
      "/admin/blog/new",
      "/api/admin/save-post",
      "/api/admin/delete-post",
      "/api/admin/hide/",
      "/api/admin/hide/x",
      "/api/admin/hidex",
      "/api/admin/HIDE",
      "/api/admin//hide",
    ]) {
      expect(isDevOnlyPath(path), path).toBe(true);
    }
    expect(isDevOnlyPath("/blog")).toBe(false);
  });
});

describe("the hide link", () => {
  it("changes nothing when it is only opened, and shows a button", async () => {
    const response = await call(GET, signed("comment"));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('<form method="post">');
    expect(response.headers.get("cache-control")).toContain("no-store");
    nothingChanged();
  });

  it.each([
    ["comment", "hideCommentById"],
    ["wall", "hideWallMessageById"],
    ["reaction", "deleteReactionById"],
  ] as const)("acts on one %s when the button is pressed", async (kind, action) => {
    const response = await call(POST, signed(kind));
    expect(response.status).toBe(200);
    expect(db[action].mock.calls).toEqual([[ID]]);
    expect(Object.values(db).filter((f) => f.mock.calls.length > 0)).toHaveLength(1);
  });

  it.each([
    ["another row", (u: URL) => u.searchParams.set("id", ID.replace("0d", "0e"))],
    ["another kind", (u: URL) => u.searchParams.set("kind", "wall")],
    ["a wrong token", (u: URL) => u.searchParams.set("t", "0123456789abcdef")],
    ["no token", (u: URL) => u.searchParams.delete("t")],
  ])("refuses a link changed to %s", async (_name, change) => {
    const url = new URL(signed("comment"));
    change(url);
    for (const route of [GET, POST]) expect((await call(route, url.href)).status).toBe(403);
    nothingChanged();
  });

  it("refuses an id that is not a plain id, even with a valid token", async () => {
    const response = await call(POST, signed("comment", '"><script>alert(1)</script>'));
    expect(response.status).toBe(400);
    nothingChanged();
  });

  it("refuses every link when the secret is not set", async () => {
    const url = signed("comment");
    vi.stubEnv("ADMIN_TOKEN_SECRET", undefined);
    expect((await call(POST, url)).status).toBe(403);
    nothingChanged();
  });
});
