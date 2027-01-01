export function getRuntimeHostOrigin(port) {
  if (typeof window !== "undefined") {
    const protocol = window.location.protocol === "https:" ? "https:" : "http:";
    return `${protocol}//${window.location.hostname}:${port}`;
  }
  return `http://localhost:${port}`;
}

export function getRuntimeHostWithPort(port) {
  if (typeof window !== "undefined") {
    return `${window.location.hostname}:${port}`;
  }
  return `localhost:${port}`;
}

/** The diner site's address without protocol, such as "localhost:3000" or "my-site.netlify.app". */
export function getSiteDomain() {
  const domain = import.meta.env.VITE_MAIN_WEBSITE_DOMAIN || import.meta.env.VITE_BASE_DOMAIN || getRuntimeHostWithPort(3000);
  return domain.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
}

/**
 * Whether restaurants live at site/spice (path) instead of spice.site (subdomain). Same rule as the backend:
 * localhost always has subdomains; IP addresses and free hosting never do.
 */
export function isPathRouting(domain = getSiteDomain()) {
  const host = domain.split(":")[0].toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost")) return false;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) return true;
  if (["vercel.app", "netlify.app", "onrender.com"].some((h) => host === h || host.endsWith(`.${h}`))) return true;
  return import.meta.env.VITE_ROUTING_MODE === "path";
}

/** Address of a page on a restaurant's own site. */
export function getRestaurantUrl(slug, path = "") {
  const domain = getSiteDomain();
  const protocol = typeof window !== "undefined" && window.location.protocol === "https:" ? "https:" : "http:";
  const cleanPath = !path || path.startsWith("/") || path.startsWith("?") ? path : `/${path}`;
  return isPathRouting(domain) ? `${protocol}//${domain}/${slug}${cleanPath}` : `${protocol}//${slug}.${domain}${cleanPath}`;
}

export function getApiUrl() {
  return (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    `${getRuntimeHostOrigin(5000)}/api`
  );
}

export function getBackendOrigin() {
  const raw =
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    getRuntimeHostOrigin(5000);
  return raw.replace(/\/api\/?$/, "");
}
