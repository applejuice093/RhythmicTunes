const test = require("node:test");
const assert = require("node:assert/strict");
const {
  MAX_SEARCH_QUERY_LENGTH,
  getSearchQuery,
  isSafeMediaUrl,
  parseBoolean,
} = require("../utils/validation");
const { parseAllowedOrigins } = require("../config/env");
const { sendServerError, shouldExposeErrorDetails } = require("../utils/http");

const createMockResponse = () => {
  const res = {
    statusCode: 200,
    body: undefined,
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(payload) {
      res.body = payload;
      return res;
    },
  };
  return res;
};

test("parseBoolean only treats true and 'true' as true", () => {
  assert.equal(parseBoolean(true), true);
  assert.equal(parseBoolean(" TRUE "), true);
  assert.equal(parseBoolean(false), false);
  assert.equal(parseBoolean("false"), false);
  assert.equal(parseBoolean("yes"), false);
  assert.equal(parseBoolean(1), false);
  assert.equal(parseBoolean({}), false);
  assert.equal(parseBoolean(undefined), false);
});

test("getSearchQuery accepts strings only, trims and caps length", () => {
  assert.equal(getSearchQuery("  lofi  "), "lofi");
  assert.equal(getSearchQuery(["a", "b"]), "");
  assert.equal(getSearchQuery(undefined), "");
  assert.equal(getSearchQuery({ $ne: "" }), "");
  assert.equal(getSearchQuery("x".repeat(500)).length, MAX_SEARCH_QUERY_LENGTH);
});

test("isSafeMediaUrl allows http(s) and root-relative paths", () => {
  assert.equal(isSafeMediaUrl("https://example.com/song.mp3"), true);
  assert.equal(isSafeMediaUrl("http://localhost:5000/uploads/a.mp3"), true);
  assert.equal(isSafeMediaUrl("/uploads/audio/123.mp3"), true);
});

test("isSafeMediaUrl rejects dangerous or malformed values", () => {
  assert.equal(isSafeMediaUrl("javascript:alert(1)"), false);
  assert.equal(isSafeMediaUrl("data:text/html,<b>hi</b>"), false);
  assert.equal(isSafeMediaUrl("//evil.example/a.mp3"), false);
  assert.equal(isSafeMediaUrl("not a url"), false);
  assert.equal(isSafeMediaUrl(""), false);
  assert.equal(isSafeMediaUrl(42), false);
});

test("parseAllowedOrigins allows all when unset and splits lists", () => {
  assert.equal(parseAllowedOrigins(undefined), true);
  assert.equal(parseAllowedOrigins(" , "), true);
  assert.deepEqual(parseAllowedOrigins("http://localhost:5173/, https://app.example.com"), [
    "http://localhost:5173",
    "https://app.example.com",
  ]);
});

test("shouldExposeErrorDetails is false only in production", () => {
  assert.equal(shouldExposeErrorDetails({ NODE_ENV: "production" }), false);
  assert.equal(shouldExposeErrorDetails({ NODE_ENV: "development" }), true);
  assert.equal(shouldExposeErrorDetails({}), true);
});

test("sendServerError hides error details in production", (t) => {
  t.mock.method(console, "error", () => {});
  const previous = process.env.NODE_ENV;
  t.after(() => {
    process.env.NODE_ENV = previous;
    if (previous === undefined) delete process.env.NODE_ENV;
  });

  process.env.NODE_ENV = "production";
  const prodRes = createMockResponse();
  sendServerError(prodRes, "Failed to fetch songs.", new Error("connection refused"));
  assert.equal(prodRes.statusCode, 500);
  assert.deepEqual(prodRes.body, { message: "Failed to fetch songs." });

  process.env.NODE_ENV = "development";
  const devRes = createMockResponse();
  sendServerError(devRes, "Failed to fetch songs.", new Error("connection refused"));
  assert.deepEqual(devRes.body, {
    message: "Failed to fetch songs.",
    error: "connection refused",
  });
});
