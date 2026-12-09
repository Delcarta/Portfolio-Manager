/**
 * Decodes the `exp` claim from a JWT access token and returns its expiration timestamp in ms.
 * Returns null if the token is malformed or does not contain a numeric `exp` claim.
 */
export function getJwtExpirationMs(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded = atob(padded);
    const payload = JSON.parse(decoded) as { exp?: unknown };

    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
      return null;
    }

    return payload.exp * 1000;
  } catch {
    return null;
  }
}

/**
 * Returns true if the JWT has an `exp` claim that is already past (accounting for clock skew).
 */
export function isJwtExpired(token: string, skewMs = 5_000): boolean {
  const expMs = getJwtExpirationMs(token);
  if (expMs === null) return false;
  return Date.now() >= expMs - skewMs;
}
