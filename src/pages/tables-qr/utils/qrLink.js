import { getRestaurantUrl } from "../../../utils/network";
import { CURRENT_RESTAURANT_ID } from "../data/tablesQRData";

/** The fallback URL a customer lands on after scanning the QR placed on `table`. */
export function buildTableQRUrl({ table, qr, restaurantId = CURRENT_RESTAURANT_ID }) {
  const tableLabel = encodeURIComponent(table?.label || table?.name || table?.id || "Table 01");
  const slug = table?.subdomain || "restaurant";
  return getRestaurantUrl(slug, `/menu/${tableLabel}`);
}
