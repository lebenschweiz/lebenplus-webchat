/** Railway may serve the canonical app and an additional *.up.railway.app
 * hostname. Compare browser origins with the actual request host as well as
 * the configured canonical URL. Reject cross-origin browser requests even
 * from sibling subdomains; custom headers cannot bypass browser preflights.
 */
export function validAssistantOrigin(request: Request, canonical: string): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site" || site === "same-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const allowed = new Set([new URL(canonical).origin, new URL(request.url).origin]);
  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN;
  if (railwayDomain) allowed.add("https://" + railwayDomain);
  // Reverse proxies may present an internal http URL despite external HTTPS.
  const host = request.headers.get("host");
  if (host) allowed.add("https://" + host);
  // Sec-Fetch-Site is a forbidden request header set by the browser itself.
  // Same-origin fetches through alternate deployment domains are legitimate.
  return allowed.has(origin) || site === "same-origin";
}
