type Env = Record<string, string | undefined>;

function isLocalUrl(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/|$)/i.test(url);
}

/**
 * API keys are optional in development and required in production by default.
 * Set MERCATO_REQUIRE_API_KEY=true/false to override explicitly.
 */
export function apiKeyRequired(env: Env = process.env): boolean {
  if (readOnlyMode(env)) return false;
  if (env.MERCATO_REQUIRE_API_KEY === "true") return true;
  if (env.MERCATO_REQUIRE_API_KEY === "false") return false;
  return env.NODE_ENV === "production";
}

/** Public site URL, with a Vercel-provided fallback for preview/production. */
export function siteUrl(env: Env = process.env): string {
  const explicit = (env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  if (explicit) return explicit;
  const vercel = (env.VERCEL_PROJECT_PRODUCTION_URL ?? env.VERCEL_URL ?? "").trim();
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

/**
 * Demo accounts and sample user data are for local development. A public
 * deployment must opt in explicitly with MERCATO_SEED_DEMO=true.
 */
export function demoMode(env: Env = process.env): boolean {
  if (env.MERCATO_SEED_DEMO === "true") return true;
  if (env.MERCATO_SEED_DEMO === "false") return false;
  return env.NODE_ENV !== "production";
}

/**
 * Portfolio mode: open a bundled demo database read-only and disable writes.
 * Used for serverless hosts without a persistent disk.
 */
export function readOnlyMode(env: Env = process.env): boolean {
  if (env.MERCATO_READ_ONLY === "true") return true;
  if (env.MERCATO_READ_ONLY === "false") return false;
  // Vercel has no persistent disk; default to the bundled read-only demo.
  return Boolean(env.VERCEL);
}

/**
 * Refuse to start a public production deployment with ambiguous security
 * settings. Local production (localhost) is left alone so demos keep working.
 */
export function assertDeployConfig(env: Env = process.env): void {
  if (env.NODE_ENV !== "production") return;
  // Read-only portfolio mode has no writes and no rate limits, so a missing
  // proxy/API-key setting must not take the whole demo down.
  if (readOnlyMode(env)) return;

  const site = (env.NEXT_PUBLIC_SITE_URL ?? "").trim();
  // Vercel has no persistent disk; never crash the portfolio deployment on
  // env details. The health check reports the real runtime problem instead.
  if (env.VERCEL) {
    if (!site) {
      console.warn("[mercato] NEXT_PUBLIC_SITE_URL is not set; using the Vercel domain fallback.");
    }
    return;
  }
  // Unset must fail loudly: it silently produced localhost metadata and
  // skipped every check below.
  if (!site) {
    throw new Error(
      "NEXT_PUBLIC_SITE_URL must be set in production (https://... for public, http://localhost:3000 for a local demo).",
    );
  }

  const isPublic = !isLocalUrl(site);
  if (!isPublic) return;

  if (!/^https:\/\//i.test(site)) {
    throw new Error("NEXT_PUBLIC_SITE_URL must use https:// in public production.");
  }
  if (!env.TRUST_PROXY) {
    throw new Error(
      "TRUST_PROXY must be set explicitly in public production (true behind a trusted proxy, false otherwise).",
    );
  }
  if (env.MERCATO_REQUIRE_API_KEY !== "true" && env.MERCATO_REQUIRE_API_KEY !== "false") {
    throw new Error(
      "MERCATO_REQUIRE_API_KEY must be set explicitly (true or false) in public production.",
    );
  }
  if (env.TRUST_PROXY !== "true") {
    console.warn(
      "[mercato] TRUST_PROXY=false: every client shares one rate-limit bucket. Put the app behind a trusted proxy and set TRUST_PROXY=true.",
    );
  }
}
