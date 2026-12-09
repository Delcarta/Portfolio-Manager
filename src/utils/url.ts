export const DEFAULT_PROJECT_IMAGE_URL =
  'https://ik.imagekit.io/IANet/ProjectImages/SamImageNotFound.jpeg';

/**
 * Validates that an external link uses a safe HTTP(S) scheme before rendering in href.
 */
export function getSafeHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Returns a validated HTTP(S) project image URL, or the default fallback image when null/empty.
 */
export function getProjectImageUrl(imageUrl?: string | null): string {
  return getSafeHttpUrl(imageUrl) ?? DEFAULT_PROJECT_IMAGE_URL;
}

/**
 * Formats an ISO timestamp string into a concise, readable date.
 */
export function formatProjectDate(isoDate?: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
