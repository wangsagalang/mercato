const BASE = "http://mercato.invalid";

/**
 * Only same-origin absolute paths are allowed. The URL parser also normalizes
 * backslashes, which browsers treat as slashes and could turn "/\evil.com" into
 * "//evil.com".
 */
export function safeRedirectPath(value: unknown, fallback: string): string {
  const raw = String(value ?? "");
  if (!raw.startsWith("/")) return fallback;
  try {
    const url = new URL(raw, BASE);
    if (url.origin !== BASE) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
