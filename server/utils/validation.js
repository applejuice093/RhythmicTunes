const mongoose = require("mongoose");

// Matches the "At least 6 characters" hint shown on the register page.
const MIN_PASSWORD_LENGTH = 6;

// Deliberately simple: one "@", no whitespace, and a dot in the domain part.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;

/** Lower-cases and trims an email; returns "" for non-string input. */
const normalizeEmail = (value) => (typeof value === "string" ? value.trim().toLowerCase() : "");

const isValidEmail = (value) => EMAIL_PATTERN.test(normalizeEmail(value));

/**
 * Returns a human-readable problem with the password, or null when it is OK.
 * @param {unknown} password
 * @returns {string | null}
 */
const getPasswordError = (password) => {
  if (typeof password !== "string" || !password) {
    return "Password is required.";
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return null;
};

// Longer search terms are almost certainly not real queries.
const MAX_SEARCH_QUERY_LENGTH = 100;

/**
 * Reads a search term from a query-string value. Express turns `?q=a&q=b` into
 * an array, so anything that isn't a string is treated as empty.
 * @param {unknown} value
 * @returns {string} trimmed query, or "" when missing/invalid
 */
const getSearchQuery = (value) =>
  typeof value === "string" ? value.trim().slice(0, MAX_SEARCH_QUERY_LENGTH) : "";

/**
 * True for media URLs the client can safely put in <audio src> / <img src>:
 * absolute http(s) URLs, or root-relative paths served by this API
 * (e.g. "/uploads/audio/123.mp3"). Rejects javascript:, data:, protocol-
 * relative "//host" URLs and anything that isn't a string.
 * @param {unknown} value
 * @returns {boolean}
 */
const isSafeMediaUrl = (value) => {
  if (typeof value !== "string") {
    return false;
  }

  const url = value.trim();

  if (url.startsWith("/") && !url.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * Interprets booleans sent as JSON or form values. Only `true` and the string
 * "true" (any case, surrounding spaces ignored) count as true, so a string like
 * "false" is never coerced to true the way `Boolean("false")` would be.
 * @param {unknown} value
 * @returns {boolean}
 */
const parseBoolean = (value) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.trim().toLowerCase() === "true";
  }

  return false;
};

const MAX_PLAYLIST_NAME_LENGTH = 100;

/** Trims a playlist name; returns "" for non-string input. */
const normalizePlaylistName = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Returns a human-readable problem with a playlist name, or null when it is OK.
 * @param {unknown} value
 * @returns {string | null}
 */
const getPlaylistNameError = (value) => {
  const name = normalizePlaylistName(value);

  if (!name) {
    return "Playlist name is required.";
  }

  if (name.length > MAX_PLAYLIST_NAME_LENGTH) {
    return `Playlist name must be at most ${MAX_PLAYLIST_NAME_LENGTH} characters.`;
  }

  return null;
};

/**
 * Parses `?page=` / `?limit=` query values into safe integers.
 * Non-numeric, negative or zero values fall back to the defaults, and
 * `limit` is clamped to `maxLimit` so clients can't request the whole
 * collection at once.
 * @param {Record<string, unknown>} query  usually `req.query`
 * @param {{ defaultLimit?: number, maxLimit?: number }} [options]
 * @returns {{ page: number, limit: number, skip: number }}
 */
const parsePagination = (query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) => {
  const toPositiveInt = (value) => {
    if (typeof value !== "string" && typeof value !== "number") return NaN;
    const parsed = parseInt(value, 10);
    return parsed > 0 ? parsed : NaN;
  };

  const page = toPositiveInt(query.page) || 1;
  const limit = Math.min(toPositiveInt(query.limit) || defaultLimit, maxLimit);

  return { page, limit, skip: (page - 1) * limit };
};

/**
 * Express middleware factory that rejects requests whose `req.params[param]`
 * is not a valid MongoDB ObjectId, before a controller turns it into a
 * Mongoose CastError (which would otherwise surface as a 500).
 *
 * @param {string} param  route parameter name, e.g. "id"
 * @param {string} label  used in the error message, e.g. "user"
 */
const validateObjectIdParam = (param = "id", label = "resource") => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) {
    return res.status(400).json({ message: `Invalid ${label} ID.` });
  }

  return next();
};

module.exports = {
  MAX_PLAYLIST_NAME_LENGTH,
  MAX_SEARCH_QUERY_LENGTH,
  MIN_PASSWORD_LENGTH,
  getPasswordError,
  getPlaylistNameError,
  getSearchQuery,
  isNonEmptyString,
  isSafeMediaUrl,
  isValidEmail,
  normalizeEmail,
  normalizePlaylistName,
  parseBoolean,
  parsePagination,
  validateObjectIdParam,
};
