/**
 * Normalize DNS gallery URL for serving from main portfolio public directory.
 * DNS API returns /portfolio/gallery/filename; main portfolio serves at /gallery/filename.
 * Pure string function - safe for client components (no fs/path imports).
 */
export function dnsUrl(url: string | undefined): string {
  if (!url) return ''
  return url.replace(/^\/portfolio\/gallery\//, '/gallery/')
}
