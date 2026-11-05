/**
 * External catalog search.
 *
 * Despite the file/function names (kept so existing imports keep working),
 * this uses the public iTunes Search API: Spotify's Web API requires a
 * Premium account for developer access, while iTunes needs no API key.
 */

const ITUNES_SEARCH_URL = "https://itunes.apple.com/search";
const SEARCH_TIMEOUT_MS = 8000;
const RESULT_LIMIT = 20;

/**
 * Maps one iTunes "song" result to the track shape the client expects.
 * @param {object} track  raw item from the iTunes `results` array
 */
const normalizeItunesTrack = (track = {}) => ({
  title: track.trackName || "Unknown title",
  artist: track.artistName || "Unknown artist",
  // iTunes returns 100x100 artwork; the same URL serves larger sizes.
  image: track.artworkUrl100 ? track.artworkUrl100.replace("100x100bb", "600x600bb") : "",
  streamUrl: track.previewUrl || "",
  duration: Math.round((Number(track.trackTimeMillis) || 0) / 1000),
  album: track.collectionName || "",
});

/**
 * Searches iTunes for songs matching `query`.
 * Rejects if the request fails, times out, or returns a non-2xx status.
 * @param {string} query
 * @param {{ fetchImpl?: typeof fetch, timeoutMs?: number }} [options]
 */
const searchSpotifyTracks = async (
  query,
  { fetchImpl = fetch, timeoutMs = SEARCH_TIMEOUT_MS } = {}
) => {
  const url =
    `${ITUNES_SEARCH_URL}?term=${encodeURIComponent(query)}` +
    `&entity=song&limit=${RESULT_LIMIT}`;

  // Without a timeout a slow upstream would hold the request open indefinitely.
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });

  if (!response.ok) {
    throw new Error(`External search failed with status ${response.status}.`);
  }

  const data = await response.json();
  const results = Array.isArray(data?.results) ? data.results : [];
  return results.map(normalizeItunesTrack);
};

module.exports = {
  normalizeItunesTrack,
  searchSpotifyTracks,
};
