/**
 * Environment variables the API cannot run without.
 * See server/.env.example for descriptions and sample values.
 */
const REQUIRED_ENV_VARS = ["MONGO_URI", "JWT_SECRET"];

/**
 * Returns the names of required variables that are missing or blank.
 * @param {Record<string, string | undefined>} env
 * @param {string[]} names  variables to check (defaults to REQUIRED_ENV_VARS)
 * @returns {string[]}
 */
const getMissingEnvVars = (env = process.env, names = REQUIRED_ENV_VARS) =>
  names.filter((name) => !env[name] || !String(env[name]).trim());

/**
 * Exits the process with a readable message when required configuration is
 * missing, instead of failing later with an obscure Mongoose or JWT error.
 */
const assertRequiredEnv = (env = process.env, names = REQUIRED_ENV_VARS) => {
  const missing = getMissingEnvVars(env, names);

  if (missing.length) {
    console.error(
      `Missing required environment variable(s): ${missing.join(", ")}. ` +
        "Copy server/.env.example to server/.env and fill in the values."
    );
    process.exit(1);
  }
};

/**
 * Builds the `origin` option for the cors middleware from CLIENT_ORIGIN, a
 * comma-separated list such as "http://localhost:5173,https://app.example.com".
 * When unset, every origin is allowed (convenient for local development).
 * @param {string | undefined} value
 * @returns {true | string[]}
 */
const parseAllowedOrigins = (value) => {
  const origins = String(value || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  return origins.length ? origins : true;
};

module.exports = {
  REQUIRED_ENV_VARS,
  assertRequiredEnv,
  getMissingEnvVars,
  parseAllowedOrigins,
};
