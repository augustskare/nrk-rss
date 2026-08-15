# nrk-rss

RSS feeds for NRK Radio podcasts, so they can be played in a normal podcast app.

Inspired by [NRSS](https://github.com/olaven/nrss) by Olav Sundfør
([@olaven](https://github.com/olaven)) — this is a simplified version of it.

## Usage

Take the slug from an NRK Radio podcast URL — for `https://radio.nrk.no/podkast/berrfoss`
that is `berrfoss` — and subscribe to:

```
https://nrk-rss.no/berrfoss
```

Each feed item also advertises a [chapters](https://podcastindex.org/namespace/1.0#chapters)
document, built from NRK's index points:

```
https://nrk-rss.no/berrfoss/<episodeId>/chapters
```
