import { afterEach, expect, it, vi } from "vitest";
import { getTotalPyPiDownloads } from "@/lib/pypi";

const urls = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `https://pypi.org/project/${prefix}-${i}/`);
const numbers = () =>
  new Response(JSON.stringify({ data: { last_day: 1, last_week: 10, last_month: 100 } }));

afterEach(() => vi.unstubAllGlobals());

it("reads many packages, never more than three at once", async () => {
  let open = 0;
  let most = 0;
  vi.stubGlobal("fetch", async () => {
    most = Math.max(most, ++open);
    await new Promise((resolve) => setTimeout(resolve, 5));
    open -= 1;
    return numbers();
  });
  const total = await getTotalPyPiDownloads([...urls("many", 21), ...urls("many", 1)]);
  expect(total).toEqual({ totalLastMonth: 2100, totalLastWeek: 210, totalLastDay: 21, packageCount: 21, complete: true });
  expect(most).toBe(3);
});

it("says when a package is missing, and asks for it again the next time", async () => {
  let refuse = true;
  vi.stubGlobal("fetch", async (url: string) =>
    refuse && url.includes("/some-1/") ? new Response("", { status: 429 }) : numbers(),
  );
  expect(await getTotalPyPiDownloads(urls("some", 3))).toMatchObject({ packageCount: 2, complete: false });
  refuse = false;
  expect(await getTotalPyPiDownloads(urls("some", 3))).toMatchObject({ packageCount: 3, complete: true });
});
