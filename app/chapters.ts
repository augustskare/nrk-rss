import type { IndexPoint } from "./nrk.ts";

/** NRK gives offsets as ISO 8601 durations; the chapters format wants plain seconds. */
function seconds(duration: string): number {
  const [, hours, minutes, secs] = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(duration) ?? [];
  return Number(hours ?? 0) * 3600 + Number(minutes ?? 0) * 60 + Number(secs ?? 0);
}

/**
 * The podcast namespace's chapters document: https://podcastindex.org/namespace/1.0#chapters
 * An episode with no index points gets an empty list rather than a 404 — the feed advertises a chapters
 * URL for every item, since whether one has chapters is only knowable after fetching the episode.
 */
export function chapters(indexPoints: IndexPoint[] = []) {
  return {
    version: "1.2.0",
    chapters: indexPoints.flatMap((point) =>
      point.startPoint ? [{ startTime: seconds(point.startPoint), title: point.title }] : [],
    ),
  };
}
