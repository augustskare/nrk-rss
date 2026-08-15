import { createRouter } from "remix/router";
import { chapters } from "./app/chapters.ts";
import { audioUrls, catalog, episode, episodes } from "./app/nrk.ts";
import { feed } from "./app/rss.ts";
import { get, route } from "remix/routes";

export const routes = route({
  podcast: get("/:slug"),
  chapters: get("/:slug/:episodeId/chapters"),
});

const router = createRouter();

const headers = (contentType: string) => ({
  "content-type": contentType,
  "cache-control": "public, max-age=3600",
});

router.map(routes, {
  actions: {
    podcast: {
      async handler({ params, url }) {
        const [podcast, list] = await Promise.all([catalog(params.slug), episodes(params.slug)]);
        if (!podcast) return new Response("Unknown podcast", { status: 404 });

        return new Response(feed(params.slug, podcast, list, await audioUrls(list), url.origin), {
          headers: headers("application/rss+xml; charset=utf-8"),
        });
      },
    },
    chapters: {
      async handler({ params }) {
        const detail = await episode(params.slug, params.episodeId);
        if (!detail) return new Response("Unknown episode", { status: 404 });

        return new Response(JSON.stringify(chapters(detail.indexPoints)), {
          headers: headers("application/json+chapters; charset=utf-8"),
        });
      },
    },
  },
});

export default {
  fetch(request: Request) {
    return router.fetch(request);
  },
};
