const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { normalizeItunesTrack, searchSpotifyTracks } = require("../services/spotifyService");
const { createToken, verifyToken } = require("../utils/token");
const { audioFilter, imageFilter } = require("../middleware/upload");

process.env.JWT_SECRET = "test-secret";

test("normalizeItunesTrack maps fields and upsizes artwork", () => {
  const track = normalizeItunesTrack({
    trackName: "Song",
    artistName: "Band",
    artworkUrl100: "https://is1.example/100x100bb.jpg",
    previewUrl: "https://audio.example/p.m4a",
    trackTimeMillis: 185400,
    collectionName: "Album",
  });

  assert.deepEqual(track, {
    title: "Song",
    artist: "Band",
    image: "https://is1.example/600x600bb.jpg",
    streamUrl: "https://audio.example/p.m4a",
    duration: 185,
    album: "Album",
  });
});

test("normalizeItunesTrack fills defaults for missing fields", () => {
  const track = normalizeItunesTrack({});
  assert.equal(track.title, "Unknown title");
  assert.equal(track.artist, "Unknown artist");
  assert.equal(track.image, "");
  assert.equal(track.duration, 0);
});

test("searchSpotifyTracks encodes the query and tolerates missing results", async () => {
  let requestedUrl;
  const fetchImpl = async (url, options) => {
    requestedUrl = url;
    assert.ok(options.signal, "request should carry an abort signal");
    return { ok: true, json: async () => ({}) };
  };

  const results = await searchSpotifyTracks("a&b c", { fetchImpl });
  assert.deepEqual(results, []);
  assert.match(requestedUrl, /term=a%26b%20c/);
});

test("searchSpotifyTracks rejects on non-2xx responses", async () => {
  const fetchImpl = async () => ({ ok: false, status: 503 });
  await assert.rejects(searchSpotifyTracks("x", { fetchImpl }), /status 503/);
});

test("createToken round-trips through verifyToken", () => {
  const payload = verifyToken(createToken("abc123"));
  assert.equal(payload.id, "abc123");
});

test("verifyToken rejects tokens signed with a different algorithm", () => {
  const token = jwt.sign({ id: "abc123" }, process.env.JWT_SECRET, { algorithm: "HS512" });
  assert.throws(() => verifyToken(token), { name: "JsonWebTokenError" });
});

const runFilter = (filter, originalname) =>
  new Promise((resolve) => {
    filter({}, { originalname }, (error, accepted) => resolve({ error, accepted }));
  });

test("upload filters accept known extensions case-insensitively", async () => {
  assert.equal((await runFilter(audioFilter, "track.MP3")).accepted, true);
  assert.equal((await runFilter(imageFilter, "cover.webp")).accepted, true);
});

test("upload filters reject other extensions with a 400 error", async () => {
  const audio = await runFilter(audioFilter, "payload.html");
  assert.equal(audio.error.status, 400);
  assert.match(audio.error.message, /not supported/);

  const image = await runFilter(imageFilter, "vector.svg");
  assert.equal(image.error.status, 400);
});
