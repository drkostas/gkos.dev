import type { APIRoute } from "astro";
import { getTotalPyPiDownloads } from "@/lib/pypi";
import { projects } from "@/data/projects";

export const prerender = false;

export const GET: APIRoute = async () => {
  try {
    const pypiUrls = projects
      .map((p) => p.pypi)
      .filter((url): url is string => Boolean(url));

    const stats = await getTotalPyPiDownloads(pypiUrls);
    // PyPI counts once a day. A total that misses a package is kept only for a minute.
    const fresh = stats.complete ? 21600 : 60;

    return new Response(JSON.stringify(stats), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=300, s-maxage=${fresh}, stale-while-revalidate=${stats.complete ? 86400 : 0}`,
      },
    });
  } catch (error) {
    // Never crash — return zeroed stats so the NPC shows fallback dialog.
    console.warn("[api/stats/pypi] uncaught error:", error);
    return new Response(
      JSON.stringify({ totalLastMonth: 0, totalLastWeek: 0, totalLastDay: 0, packageCount: 0 }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
};
