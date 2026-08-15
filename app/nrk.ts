const PSAPI = "https://psapi.nrk.no";

/** The subset of NRK's podcast catalog response the feed's <channel> needs. */
export type Catalog = {
  series: {
    titles: { title: string; subtitle?: string };
    category?: { id?: string; name?: string };
    squareImage?: Image[];
    image?: Image[];
  };
};

export type Image = { url: string; width: number };

/** The subset of an NRK episode the feed's <item> needs. Notably: no audio URL. */
export type Episode = {
  episodeId: string;
  titles: { title: string; subtitle?: string };
  date: string;
  durationInSeconds: number;
  squareImage?: Image[];
  image?: Image[];
  _links?: { share?: { href?: string } };
};

async function json<T>(url: string): Promise<T | null> {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  return response.ok ? ((await response.json()) as T) : null;
}

export function catalog(slug: string) {
  return json<Catalog>(`${PSAPI}/radio/catalog/podcast/${slug}`);
}

/**
 * Kept at 30 because the feed fetches one playback manifest per episode: 30 episodes + 1 catalog + 1
 * episode list = 32 subrequests, comfortably under the Workers free-plan cap of 50.
 */
export const PAGE_SIZE = 30;

export async function episodes(slug: string, pageSize = PAGE_SIZE): Promise<Episode[]> {
  const page = await json<{ _embedded?: { episodes?: Episode[] } }>(
    `${PSAPI}/radio/catalog/podcast/${slug}/episodes?page=1&pageSize=${pageSize}`,
  );
  return page?._embedded?.episodes ?? [];
}

/**
 * The audio URL lives only in the playback manifest — one fetch per episode, and unavoidable: the mp3
 * filename cannot be derived from the episodeId. Measured across 60 episodes, 43% diverge from any pattern —
 * the sequence marker varies (_0_/_1_/_2_), older series use a dated filename scheme entirely, and the uuid
 * in the filename is frequently unrelated to the episodeId.
 */
export async function audioUrl(episodeId: string): Promise<string | null> {
  const manifest = await json<{ playable?: { assets?: { url: string }[] } }>(
    `${PSAPI}/playback/manifest/podcast/${episodeId}`,
  );
  return manifest?.playable?.assets?.[0]?.url ?? null;
}

/** Resolves every episode's audio URL concurrently; `null` for any that has none. */
export function audioUrls(episodes: Episode[]): Promise<(string | null)[]> {
  return Promise.all(episodes.map((episode) => audioUrl(episode.episodeId)));
}

/** One of NRK's chapter markers. `startPoint` is an ISO 8601 duration into the episode, e.g. `PT18M39S`. */
export type IndexPoint = { title?: string; startPoint?: string };

/**
 * A single episode, which — unlike the episode list — carries `indexPoints`. Fetched lazily by the chapters
 * route rather than during feed assembly, so it costs the feed no subrequests. Index points are sparse:
 * across a sample of 8 episodes only 2 had any, so most requests here legitimately return an empty list.
 */
export function episode(slug: string, episodeId: string) {
  return json<{ indexPoints?: IndexPoint[] }>(
    `${PSAPI}/radio/catalog/podcast/${slug}/episodes/${episodeId}`,
  );
}

/** NRK ships each image at several widths, smallest first. Feeds want the biggest. */
export function largest(images: Image[] | undefined): string | undefined {
  return images?.reduce((a, b) => (b.width > a.width ? b : a)).url;
}
