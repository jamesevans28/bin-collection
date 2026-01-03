import type { GeocodedAddress } from "../../shared/types.js";

const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org";

// Rate limiting: Nominatim requires max 1 request per second
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 1100; // 1.1 seconds to be safe

async function rateLimitedFetch(url: string): Promise<Response> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;

  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise((resolve) =>
      setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest)
    );
  }

  lastRequestTime = Date.now();

  return fetch(url, {
    headers: {
      "User-Agent": "BinCollectionReminder/1.0 (bin-reminder-app)",
      Accept: "application/json",
    },
  });
}

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address: {
    house_number?: string;
    road?: string;
    suburb?: string;
    city?: string;
    municipality?: string;
    state?: string;
    state_district?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
}

/**
 * Search for addresses using Nominatim (OpenStreetMap)
 * Works for any Australian address
 */
export async function searchAddresses(query: string): Promise<GeocodedAddress[]> {
  try {
    // Add Australia to narrow down results
    const searchQuery = `${query}, Australia`;

    const url =
      `${NOMINATIM_BASE_URL}/search?` +
      new URLSearchParams({
        q: searchQuery,
        format: "json",
        addressdetails: "1",
        limit: "10",
        countrycodes: "au",
      }).toString();

    const response = await rateLimitedFetch(url);

    if (!response.ok) {
      console.error(`Nominatim API error: ${response.status}`);
      return [];
    }

    const results: NominatimResult[] = await response.json();

    // Filter and map results to our format
    return results
      .filter((r) => {
        // Must have a street name
        return !!r.address.road;
      })
      .map((r) => {
        const state = extractState(r.address.state || r.address.state_district || "");
        return {
          streetNumber: r.address.house_number || "",
          streetName: r.address.road || "",
          suburb: r.address.suburb || r.address.city || r.address.municipality || "",
          postcode: r.address.postcode || "",
          state,
          fullAddress: formatFullAddress(r.address, state),
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon),
        };
      });
  } catch (error) {
    console.error("Error searching addresses:", error);
    return [];
  }
}

/**
 * Reverse geocode coordinates to get address
 */
export async function reverseGeocode(lat: number, lng: number): Promise<GeocodedAddress | null> {
  try {
    const url =
      `${NOMINATIM_BASE_URL}/reverse?` +
      new URLSearchParams({
        lat: lat.toString(),
        lon: lng.toString(),
        format: "json",
        addressdetails: "1",
      }).toString();

    const response = await rateLimitedFetch(url);

    if (!response.ok) {
      console.error(`Nominatim reverse geocode error: ${response.status}`);
      return null;
    }

    const result: NominatimResult = await response.json();

    if (!result.address?.road) {
      return null;
    }

    const state = extractState(result.address.state || result.address.state_district || "");

    return {
      streetNumber: result.address.house_number || "",
      streetName: result.address.road,
      suburb: result.address.suburb || result.address.city || result.address.municipality || "",
      postcode: result.address.postcode || "",
      state,
      fullAddress: formatFullAddress(result.address, state),
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
    };
  } catch (error) {
    console.error("Error reverse geocoding:", error);
    return null;
  }
}

/**
 * Extract Australian state abbreviation
 */
function extractState(stateStr: string): string {
  const lower = stateStr.toLowerCase();
  if (lower.includes("victoria")) return "VIC";
  if (lower.includes("new south wales")) return "NSW";
  if (lower.includes("queensland")) return "QLD";
  if (lower.includes("western australia")) return "WA";
  if (lower.includes("south australia")) return "SA";
  if (lower.includes("tasmania")) return "TAS";
  if (lower.includes("northern territory")) return "NT";
  if (lower.includes("australian capital territory")) return "ACT";
  // Return as-is if already abbreviated
  if (["VIC", "NSW", "QLD", "WA", "SA", "TAS", "NT", "ACT"].includes(stateStr.toUpperCase())) {
    return stateStr.toUpperCase();
  }
  return stateStr;
}

function formatFullAddress(address: NominatimResult["address"], state: string): string {
  const parts: string[] = [];

  if (address.house_number && address.road) {
    parts.push(`${address.house_number} ${address.road}`);
  } else if (address.road) {
    parts.push(address.road);
  }

  if (address.suburb || address.city || address.municipality) {
    parts.push(address.suburb || address.city || address.municipality || "");
  }

  if (state) {
    parts.push(state);
  }

  if (address.postcode) {
    parts.push(address.postcode);
  }

  return parts.join(", ");
}
