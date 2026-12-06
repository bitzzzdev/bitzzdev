/**
 * Normalize DNS gallery URL for serving from main portfolio public directory.
 * DNS serves static files at /public/images/, /public/json/, /public/mds/.
 * Prepends DNS deployment base URL to construct full absolute URLs.
 * Pure string function - safe for server components (uses process.env).
 */
export function dnsUrl(url: string | undefined): string {
  if (!url) return ''
  const base = process.env.DNS_DEPLOYMENT_URL || ''
  return base + url.replace(/^\/public\//, '/')
}
