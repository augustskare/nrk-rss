import { largest, type Catalog, type Episode } from "./nrk.ts";

function escape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** RSS wants RFC 822 dates; NRK gives ISO 8601 with an offset. */
function rfc822(date: string): string {
  return new Date(date).toUTCString();
}

function tag(name: string, value: string | undefined): string {
  return value ? `<${name}>${escape(value)}</${name}>` : "";
}

/**
 * NRK's nine category ids (from `psapi.nrk.no/radio/pages`) don't overlap Apple's fixed vocabulary, and an
 * itunes:category outside that vocabulary fails feed validation. The set is small and closed, so it maps
 * exactly; the fallback only covers NRK introducing a category we haven't seen.
 */
const APPLE_CATEGORY: Record<string, string> = {
  forstaa: "News",
  sport: "Sports",
  barn: "Kids & Family",
  dokumentar: "Society & Culture",
  humor: "Comedy",
  hoerespill: "Fiction",
  musikk: "Music",
  kultur: "Society & Culture",
  samisk: "Society & Culture",
};

function item(episode: Episode, audio: string, chapters: string): string {
  const image = largest(episode.squareImage) ?? largest(episode.image);
  const link = episode._links?.share?.href;

  return `<item>
      ${tag("title", episode.titles.title)}
      ${tag("description", episode.titles.subtitle)}
      ${tag("itunes:summary", episode.titles.subtitle)}
      <guid isPermaLink="false">${escape(episode.episodeId)}</guid>
      <pubDate>${rfc822(episode.date)}</pubDate>
      <itunes:duration>${episode.durationInSeconds}</itunes:duration>
      ${image ? `<itunes:image href="${escape(image)}"/>` : ""}
      ${link ? `<link>${escape(link)}</link>` : ""}
      <podcast:chapters url="${escape(chapters)}" type="application/json+chapters"/>
      <enclosure url="${escape(audio)}" type="audio/mpeg" length="0"/>
    </item>`;
}

export function feed(
  slug: string,
  catalog: Catalog,
  episodes: Episode[],
  audioUrls: (string | null)[],
  origin: string,
): string {
  const { series } = catalog;
  const image = largest(series.squareImage) ?? largest(series.image);
  const category = APPLE_CATEGORY[series.category?.id ?? ""] ?? "Society & Culture";

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0">
  <channel>
    ${tag("title", series.titles.title)}
    ${tag("description", series.titles.subtitle)}
    ${tag("itunes:summary", series.titles.subtitle)}
    ${tag("itunes:author", "NRK")}
    <language>no</language>
    <itunes:explicit>false</itunes:explicit>
    <link>https://radio.nrk.no/podkast/${escape(slug)}</link>
    ${tag("category", series.category?.name)}
    <itunes:category text="${escape(category)}"/>
    ${image ? `<itunes:image href="${escape(image)}"/>` : ""}
    ${episodes
      // An episode without a resolvable audio URL has nothing to enclose, so it is not an item.
      .map((episode, index) => [episode, audioUrls[index]] as const)
      .filter((pair): pair is readonly [Episode, string] => pair[1] !== null)
      .map(([episode, audio]) =>
        item(episode, audio, `${origin}/${encodeURIComponent(slug)}/${episode.episodeId}/chapters`),
      )
      .join("\n    ")}
  </channel>
</rss>
`;
}
