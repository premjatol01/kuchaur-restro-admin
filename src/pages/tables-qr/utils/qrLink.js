import { getRuntimeHostWithPort } from "../../../utils/network";
import { CURRENT_RESTAURANT_ID } from "../data/tablesQRData";

/** The fallback URL a customer lands on after scanning the QR placed on `table`. */
export function buildTableQRUrl({ table, qr, restaurantId = CURRENT_RESTAURANT_ID }) {
  const mainDomain =
    import.meta.env.VITE_MAIN_WEBSITE_DOMAIN ||
    import.meta.env.VITE_BASE_DOMAIN || getRuntimeHostWithPort(3000);
  const protocol = typeof window !== "undefined" && window.location.protocol === "https:" ? "https:" : "http:";
  const isPathMode =
    import.meta.env.VITE_ROUTING_MODE === "path" ||
    mainDomain.includes("vercel.app") ||
    mainDomain.includes("onrender.com");

  const tableLabel = encodeURIComponent(table?.label || table?.name || table?.id || "Table 01");
  const slug = table?.subdomain || "restaurant";

  if (isPathMode) {
    return `${protocol}//${mainDomain}/${slug}/menu/${tableLabel}`;
  }
  return `${protocol}//${slug}.${mainDomain}/menu/${tableLabel}`;
}
