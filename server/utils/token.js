const jwt = require("jsonwebtoken");

// Tokens are signed with a shared secret, so only HMAC-SHA256 is accepted.
// Pinning the algorithm stops a token signed some other way from verifying.
const JWT_ALGORITHM = "HS256";
const TOKEN_LIFETIME = "7d";

/** Issues a session token for the given user id. */
const createToken = (userId) =>
  jwt.sign({ id: String(userId) }, process.env.JWT_SECRET, {
    algorithm: JWT_ALGORITHM,
    expiresIn: TOKEN_LIFETIME,
  });

/**
 * Verifies a token and returns its payload. Throws jsonwebtoken's
 * TokenExpiredError / JsonWebTokenError on failure.
 */
const verifyToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET, { algorithms: [JWT_ALGORITHM] });

module.exports = {
  JWT_ALGORITHM,
  TOKEN_LIFETIME,
  createToken,
  verifyToken,
};
