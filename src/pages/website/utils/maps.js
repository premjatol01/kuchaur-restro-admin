// Map helpers & Geocoding utilities.

const hasValue = (v) => String(v ?? "").trim() !== "";

export function hasCoordinates(location) {
  return hasValue(location?.latitude) && hasValue(location?.longitude);
}

export function formatAddress(location) {
  if (!location) return "";
  const house = location.houseNumber || location.line1 || "";
  const street = location.street || location.line2 || location.addressLine || "";
  const area = location.area || "";
  const landmark = location.landmark ? `Near ${location.landmark}` : "";
  const city = location.city || "";
  const state = location.state || "";
  const pincode = location.pincode || "";
  const country = location.country || "India";

  return [house, street, area, landmark, city, state, pincode, country]
    .filter(hasValue)
    .map((v) => String(v).trim())
    .join(", ");
}

function getQuery(location) {
  if (hasCoordinates(location)) {
    return `${String(location.latitude).trim()},${String(location.longitude).trim()}`;
  }
  return formatAddress(location);
}

export function buildViewUrl(location) {
  const query = getQuery(location);
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : "";
}

export function buildDirectionsUrl(location) {
  if (hasCoordinates(location)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${location.latitude},${location.longitude}`;
  }
  const query = formatAddress(location);
  return query ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}` : "";
}

/**
 * Smart address geocoding with multi-tier candidate queries.
 * Prevents returning a generic city center when an exact address or area is searched.
 */
export async function geocodeAddress(location) {
  if (!location) return null;

  const houseNumber = String(location.houseNumber || location.line1 || "").trim();
  const street = String(location.street || location.line2 || location.addressLine || "").trim();
  const area = String(location.area || "").trim();
  const landmark = String(location.landmark || "").trim();
  const city = String(location.city ?? "").trim();
  const state = String(location.state ?? "").trim();
  const pincode = String(location.pincode ?? "").trim();
  const country = String(location.country ?? "India").trim();

  const candidates = [];

  const streetDetails = [houseNumber, street, area].filter(hasValue).join(", ");

  // 1. Full combination if detailed address is provided
  const fullParts = [
    streetDetails,
    landmark ? `Near ${landmark}` : null,
    city,
    state,
    pincode,
    country
  ].filter(hasValue);
  if (fullParts.length > 0) {
    candidates.push(fullParts.join(", "));
  }

  // 2. street + city + state + country
  if (streetDetails && city) {
    candidates.push([streetDetails, city, state, country].filter(hasValue).join(", "));
  }

  // 3. area + city + state + country
  if (area && city) {
    candidates.push([area, city, state, country].filter(hasValue).join(", "));
  }

  // 4. landmark + city + state + country
  if (landmark && city) {
    candidates.push([landmark, city, state, country].filter(hasValue).join(", "));
  }

  // 5. Clean street (remove Shop/Flat/Plot prefix) + city + state + country
  if (street) {
    const cleanStreet = street
      .replace(/^(shop|flat|plot|room|door|house|no\.?|#)\s*[\d\w-]+\s*,?/i, "")
      .replace(/(near|opp|opposite|behind|beside)\s+[^,]*,?/i, "")
      .trim();

    if (cleanStreet && cleanStreet !== street && city) {
      candidates.push([cleanStreet, city, state, country].filter(hasValue).join(", "));
    }
  }

  // 6. Valid 6-digit Pincode with city/state (very accurate in India)
  if (pincode && /^\d{6}$/.test(pincode)) {
    if (city) {
      candidates.push([city, pincode, state, country].filter(hasValue).join(", "));
    }
    candidates.push(`${pincode}, ${country}`);
  }

  // 7. City + State + Country (e.g. Barmer, Rajasthan, India)
  if (city) {
    candidates.push([city, state, country].filter(hasValue).join(", "));
    candidates.push([city, country].filter(hasValue).join(", "));
  }

  // Deduplicate candidates preserving order
  const uniqueCandidates = [...new Set(candidates.filter(Boolean))];

  for (const q of uniqueCandidates) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "KuchAurRestaurantAdmin/1.0",
        },
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const item = data[0];
          return {
            latitude: parseFloat(item.lat).toFixed(6),
            longitude: parseFloat(item.lon).toFixed(6),
            displayName: item.display_name,
            matchedQuery: q,
          };
        }
      }
    } catch (err) {
      console.warn("Geocoding query error:", q, err);
    }
  }

  return null;
}

/**
 * Reverse geocodes coordinates into a human-readable place description.
 */
export async function reverseGeocode(lat, lng) {
  if (!lat || !lng) return "";
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "KuchAurRestaurantAdmin/1.0",
      },
    });
    if (res.ok) {
      const data = await res.json();
      return data.display_name || "";
    }
  } catch (err) {
    console.warn("Reverse geocode error:", err);
  }
  return "";
}

/**
 * Parses user input for Google Maps links, query strings, or direct coordinates.
 * Returns { latitude, longitude, source } or { isShortUrl: true, url } or null.
 */
export function parseLocationInput(raw) {
  if (!raw || typeof raw !== "string") return null;
  const str = raw.trim();

  // 1. Direct decimal coordinates (e.g. "25.753214, 71.396521" or "25.753214 71.396521")
  const coordMatch = str.match(/^(?:lat(?:itude)?[:\s]*)?(-?\d{1,2}(?:\.\d+)?)\s*[, \t/]+\s*(?:lon(?:gitude)?|lng[:\s]*)?(-?\d{1,3}(?:\.\d+)?)$/i);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lng = parseFloat(coordMatch[2]);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: lat.toFixed(6), longitude: lng.toFixed(6), source: "coordinates" };
    }
  }

  // 1b. Labeled decimal coordinates (e.g. "lat: 25.753214, lng: 71.396521")
  const labeledMatch = str.match(/lat(?:itude)?[:\s]+(-?\d{1,2}(?:\.\d+)?)[,\s]+(?:lon(?:gitude)?|lng)[:\s]+(-?\d{1,3}(?:\.\d+)?)/i);
  if (labeledMatch) {
    const lat = parseFloat(labeledMatch[1]);
    const lng = parseFloat(labeledMatch[2]);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: lat.toFixed(6), longitude: lng.toFixed(6), source: "labeled_coordinates" };
    }
  }

  // 2. DMS coordinates (e.g. 25°45'11.6"N 71°23'47.5"E)
  const dmsMatch = str.match(/(\d+)°\s*(\d+)'\s*([\d.]+)"?\s*([NS])\s*[, ]+\s*(\d+)°\s*(\d+)'\s*([\d.]+)"?\s*([EW])/i);
  if (dmsMatch) {
    const lat = (parseFloat(dmsMatch[1]) + parseFloat(dmsMatch[2]) / 60 + parseFloat(dmsMatch[3]) / 3600) * (dmsMatch[4].toUpperCase() === "S" ? -1 : 1);
    const lng = (parseFloat(dmsMatch[5]) + parseFloat(dmsMatch[6]) / 60 + parseFloat(dmsMatch[7]) / 3600) * (dmsMatch[8].toUpperCase() === "W" ? -1 : 1);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: lat.toFixed(6), longitude: lng.toFixed(6), source: "dms" };
    }
  }

  // 3. Short URL check (needs backend redirect resolution due to CORS)
  if (/maps\.app\.goo\.gl|goo\.gl\/maps/i.test(str)) {
    const urlMatch = str.match(/https?:\/\/[^\s]+/i);
    return { isShortUrl: true, url: urlMatch ? urlMatch[0] : str };
  }

  // 4. Google Maps URLs with @lat,lng
  const atMatch = str.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (atMatch) {
    const lat = parseFloat(atMatch[1]);
    const lng = parseFloat(atMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: lat.toFixed(6), longitude: lng.toFixed(6), source: "url_at" };
    }
  }

  // 5. Query param coordinates (q=lat,lng or query=lat,lng or ll=lat,lng or destination=lat,lng or daddr=lat,lng)
  const queryMatch = str.match(/[?&](?:q|query|ll|destination|daddr|saddr)=(-?\d{1,2}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)/i);
  if (queryMatch) {
    const lat = parseFloat(queryMatch[1]);
    const lng = parseFloat(queryMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: lat.toFixed(6), longitude: lng.toFixed(6), source: "url_query" };
    }
  }

  // 6. Embed protobuf coordinates (!3dlat!4dlng or !2dlng!3dlat)
  const embed3d4d = str.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (embed3d4d) {
    return { latitude: parseFloat(embed3d4d[1]).toFixed(6), longitude: parseFloat(embed3d4d[2]).toFixed(6), source: "url_embed" };
  }
  const embed2d3d = str.match(/!2d(-?\d{1,3}\.\d+)!3d(-?\d{1,2}\.\d+)/);
  if (embed2d3d) {
    return { latitude: parseFloat(embed2d3d[2]).toFixed(6), longitude: parseFloat(embed2d3d[1]).toFixed(6), source: "url_embed" };
  }

  return null;
}

/**
 * Promisified browser geolocation with high accuracy and clear error messages.
 */
export function getDeviceLocation() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      return reject(new Error("Geolocation is not supported by your browser."));
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        resolve({
          latitude: lat.toFixed(6),
          longitude: lng.toFixed(6),
          accuracy: Math.round(position.coords.accuracy),
        });
      },
      (error) => {
        let message = "Unable to retrieve device GPS location.";
        if (error.code === 1) {
          message = "Location permission was denied. Please allow location access in your browser settings.";
        } else if (error.code === 2) {
          message = "Device location unavailable. Please ensure your device GPS is turned on.";
        } else if (error.code === 3) {
          message = "Location request timed out. Please try again.";
        }
        reject(new Error(message));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}
