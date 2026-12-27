// @vitest-environment node
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";

let server: Server | undefined;

/** getWallMessageCount, talking to a local database server that answers with `listener`. */
async function countFrom(listener: RequestListener) {
  server = createServer(listener);
  await new Promise<void>((done) => server!.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  vi.resetModules();
  vi.stubEnv("PUBLIC_SUPABASE_URL", `http://127.0.0.1:${port}`);
  vi.stubEnv("PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
  return (await import("@/lib/supabase")).getWallMessageCount;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  server?.closeAllConnections();
  server?.close();
});

describe("getWallMessageCount", () => {
  it("returns the count the database gives", async () => {
    const count = await countFrom((_req, res) => {
      res.writeHead(200, { "Content-Range": "0-6/7" }).end();
    });
    expect(await count()).toBe(7);
  });

  it("stops waiting for a database that never answers", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let asked = 0;
    const count = await countFrom(() => {
      asked += 1; // the request arrives, and no answer is sent
    });
    const start = Date.now();
    expect(await count(300)).toBeNull();
    expect(asked).toBe(1);
    expect(Date.now() - start).toBeLessThan(3000);
  }, 15000);

  it("returns null, not 0, when the database refuses", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const count = await countFrom((_req, res) => {
      res.writeHead(400).end();
    });
    expect(await count()).toBeNull();
  });
});
