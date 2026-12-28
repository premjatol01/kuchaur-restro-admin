// Centralized live validation and character limits for the Portal Handler module.

export const PORTAL_LIMITS = {
  SEARCH_QUERY: 60,
  OFFER_TITLE: 80,
  OFFER_SUBTITLE: 160,
  OFFER_ANNOUNCEMENT: 220,
  WAITER_OPTION: 40,
  WAITER_INSTRUCTIONS: 200,
  IG_HANDLE: 60,
  FOLLOWERS_LABEL: 40,
  PLACE_NAME: 120,
  FB_PAGE_NAME: 100,
  SOCIAL_URL: 300,
  WHATSAPP_NUMBER: 20,
  WHATSAPP_LABEL: 80,
  WIFI_SSID: 32,
  WIFI_PASSWORD: 63,
  CAMPAIGN_TITLE: 100,
  CAMPAIGN_DESC: 200,
  TRIVIA_QUESTION: 200,
  TRIVIA_OPTION: 80,
  TRIVIA_EXPLANATION: 250,
  DARE_TEXT: 160,
  GEOFENCE_MIN: 10,
  GEOFENCE_MAX: 5000,
};

const URL_REGEX = /^https?:\/\/([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/[^\s]*)?$/i;
const IG_HANDLE_REGEX = /^@?[A-Za-z0-9._]+$/;

export function validatePortalText(value, { label = "Field", required = false, min = 0, max } = {}) {
  const str = String(value ?? "");
  const trimmed = str.trim();

  if (typeof max === "number" && str.length > max) {
    return `${label} cannot exceed ${max} characters.`;
  }
  if (required && trimmed.length === 0) {
    return str.length > 0 ? `${label} cannot contain only spaces.` : `${label} is required.`;
  }
  if (!required && str.length > 0 && trimmed.length === 0) {
    return `${label} cannot contain only spaces.`;
  }
  if (trimmed.length > 0 && min > 0 && trimmed.length < min) {
    return `${label} must be at least ${min} characters.`;
  }
  return "";
}

export function validatePortalUrl(value, { label = "URL", required = false, max = PORTAL_LIMITS.SOCIAL_URL } = {}) {
  const str = String(value ?? "");
  const trimmed = str.trim();

  if (str.length > max) {
    return `${label} cannot exceed ${max} characters.`;
  }
  if (required && trimmed.length === 0) {
    return `${label} is required.`;
  }
  if (!trimmed) return "";
  if (!URL_REGEX.test(trimmed)) {
    return `Enter a valid ${label.toLowerCase()} starting with http:// or https://`;
  }
  return "";
}

export function validateInstagramHandle(value) {
  const str = String(value ?? "");
  const trimmed = str.trim();
  if (!str) return "";
  if (str.length > PORTAL_LIMITS.IG_HANDLE) {
    return `Instagram handle cannot exceed ${PORTAL_LIMITS.IG_HANDLE} characters.`;
  }
  if (!trimmed) return "Instagram handle cannot contain only spaces.";
  if (trimmed === "@") return "Enter a handle name after @.";
  if (!IG_HANDLE_REGEX.test(trimmed)) {
    return "Use only letters, numbers, dots (.), underscores (_), and optional @.";
  }
  return "";
}

export function validateStarRating(value) {
  const str = String(value ?? "").trim();
  if (!str) return "";
  const num = Number(str);
  if (Number.isNaN(num) || num < 1 || num > 5) {
    return "Rating must be between 1.0 and 5.0.";
  }
  return "";
}

export function validateReviewCount(value) {
  if (value === "" || value === null || value === undefined) return "";
  const num = Number(value);
  if (Number.isNaN(num) || !Number.isInteger(num) || num < 0) {
    return "Review count must be 0 or higher.";
  }
  if (num > 10000000) {
    return "Review count cannot exceed 10,000,000.";
  }
  return "";
}

export function validateWhatsappNumber(value) {
  const str = String(value ?? "");
  const trimmed = str.trim();
  if (!str) return "";
  if (str.length > PORTAL_LIMITS.WHATSAPP_NUMBER) {
    return `WhatsApp number cannot exceed ${PORTAL_LIMITS.WHATSAPP_NUMBER} characters.`;
  }
  if (!trimmed) return "WhatsApp number cannot contain only spaces.";
  if (/[^+\d\s()-]/.test(trimmed)) {
    return "Use only digits, +, spaces, hyphens, or parentheses.";
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return "Enter a valid phone number with 10 to 15 digits.";
  }
  return "";
}

export function validateWifiSsid(value, enabled = false) {
  return validatePortalText(value, {
    label: "Wi-Fi Network Name (SSID)",
    required: enabled,
    min: 1,
    max: PORTAL_LIMITS.WIFI_SSID,
  });
}

export function validateWifiPassword(value, security = "WPA2", enabled = false) {
  if (security === "Open") return "";
  const str = String(value ?? "");
  if (str.length > PORTAL_LIMITS.WIFI_PASSWORD) {
    return `Wi-Fi password cannot exceed ${PORTAL_LIMITS.WIFI_PASSWORD} characters.`;
  }
  if (enabled && str.length === 0) {
    return "Wi-Fi password is required unless security is Open.";
  }
  if (str.length > 0 && str.length < 8) {
    return `Password must be at least 8 characters (${str.length}/8).`;
  }
  return "";
}

export function validateGeofenceRadius(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "Radius is required.";
  const num = Number(raw);
  if (Number.isNaN(num) || !Number.isInteger(num) || num < PORTAL_LIMITS.GEOFENCE_MIN || num > PORTAL_LIMITS.GEOFENCE_MAX) {
    return `Radius must be between ${PORTAL_LIMITS.GEOFENCE_MIN} and ${PORTAL_LIMITS.GEOFENCE_MAX} meters.`;
  }
  return "";
}

export function validatePortalBeforePublish(portalData) {
  if (!portalData) return "";
  const ops = portalData.operations || {};
  const social = portalData.socialMedia || {};
  const offers = portalData.offers || {};
  const waiter = portalData.waiterRequest || {};

  const checks = [
    validatePortalText(offers.title, { label: "Offers Section Title", max: PORTAL_LIMITS.OFFER_TITLE }),
    validatePortalText(offers.subtitle, { label: "Offers Section Subtitle", max: PORTAL_LIMITS.OFFER_SUBTITLE }),
    validatePortalText(offers.bannerAnnouncement, { label: "Offers Announcement Note", max: PORTAL_LIMITS.OFFER_ANNOUNCEMENT }),
    validatePortalText(waiter.instructionsText, { label: "Waiter Instruction Text", max: PORTAL_LIMITS.WAITER_INSTRUCTIONS }),
    validateInstagramHandle(social.instagram?.handle),
    validatePortalUrl(social.instagram?.url, { label: "Instagram URL" }),
    validatePortalUrl(social.googleReview?.reviewUrl, { label: "Google Review Link" }),
    validateStarRating(social.googleReview?.starRating),
    validateReviewCount(social.googleReview?.reviewCount),
    validateWhatsappNumber(social.whatsapp?.displayNumber),
    validatePortalUrl(social.facebook?.url, { label: "Facebook Page URL" }),
    social.wifiSharing?.enabled
      ? validateWifiSsid(social.wifiSharing?.ssid, true) ||
        validateWifiPassword(social.wifiSharing?.password, social.wifiSharing?.security, true)
      : "",
    ops.geofencing?.enabled ? validateGeofenceRadius(ops.geofencing?.radiusMeters) : "",
    ops.sessionEndRedirect?.target === "google_review"
      ? validatePortalUrl(ops.sessionEndRedirect?.googleReviewUrl, { label: "Google Maps Review Link", required: true })
      : "",
  ];

  return checks.find(Boolean) || "";
}
