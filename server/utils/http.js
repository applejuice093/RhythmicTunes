/**
 * Whether raw error messages may be returned to API clients. They help while
 * developing, but in production they can leak internals (query details,
 * library errors), so they are only logged server-side.
 */
const shouldExposeErrorDetails = (env = process.env) => env.NODE_ENV !== "production";

/**
 * Logs an unexpected error and sends a 500 `{ message }` response.
 * Outside production the original error message is included as `error`.
 * @param {import("express").Response} res
 * @param {string} message  client-facing summary, e.g. "Failed to fetch songs."
 * @param {unknown} error
 */
const sendServerError = (res, message, error) => {
  console.error(`${message}`, error);

  const body = { message };
  if (shouldExposeErrorDetails() && error && error.message) {
    body.error = error.message;
  }

  return res.status(500).json(body);
};

module.exports = {
  sendServerError,
  shouldExposeErrorDetails,
};
