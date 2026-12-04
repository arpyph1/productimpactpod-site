// Compatibility shim — vault's homepage imports from @lib/rss.
// Bridges vault's naming (fetchPodcastEpisodes/fetchSubstackEditions)
// to our split lib files (getPodcastEpisodes/getSubstackPosts).

import { getPodcastEpisodes, type PodcastEpisode } from "./podcast-rss";
import { getSubstackPosts, type SubstackPost } from "./substack";

const PODCAST_FEED_URL = import.meta.env.PUBLIC_PODCAST_RSS_URL ?? "https://anchor.fm/s/f32cce5c/podcast/rss";
const SUBSTACK_URL =
  import.meta.env.PUBLIC_SUBSTACK_URL ??
  "https://productimpactpod.substack.com";

let _allEpisodes: Promise<PodcastEpisode[]> | null = null;

// The whole feed, fetched once per build and shared by every page.
export function fetchAllPodcastEpisodes(): Promise<PodcastEpisode[]> {
  if (!_allEpisodes) {
    _allEpisodes = getPodcastEpisodes(PODCAST_FEED_URL, Number.MAX_SAFE_INTEGER).then((r) => r.episodes);
  }
  return _allEpisodes;
}

export async function fetchPodcastEpisodes(count = 12): Promise<PodcastEpisode[]> {
  return (await fetchAllPodcastEpisodes()).slice(0, count);
}

export async function fetchSubstackEditions(count = 3): Promise<SubstackPost[]> {
  return getSubstackPosts(SUBSTACK_URL, count);
}

export type { PodcastEpisode, SubstackPost };
