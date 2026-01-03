import type {
  GeocodedAddress,
  StreetCollectionData,
  CollectionCalendarResponse,
  SubmitStreetDataRequest,
  SubmitStreetDataResponse,
  ReminderTime,
  DataStats,
  AddressSearchResult,
  AddressInferenceDetails,
} from "../../shared/types.js";

const API_BASE = "/api";

class Api {
  private async fetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Request failed" }));
      throw new Error(error.error || "Request failed");
    }

    return response.json();
  }

  // Address endpoints - uses Nominatim geocoding
  async searchAddresses(query: string): Promise<{
    success: boolean;
    addresses: AddressSearchResult[];
    error?: string;
  }> {
    return this.fetch(`/address/search?q=${encodeURIComponent(query)}`);
  }

  // Look up collection data for a specific address
  async lookupAddress(
    streetNumber: string,
    streetName: string,
    suburb: string,
    postcode?: string
  ): Promise<{
    success: boolean;
    found: boolean;
    collectionData?: StreetCollectionData;
    needsConfirmation?: boolean;
    inference?: AddressInferenceDetails;
    message?: string;
  }> {
    return this.fetch("/address/lookup", {
      method: "POST",
      body: JSON.stringify({ streetNumber, streetName, suburb, postcode }),
    });
  }

  // Submit new street collection data (crowdsourced)
  async submitStreetData(data: SubmitStreetDataRequest): Promise<SubmitStreetDataResponse> {
    return this.fetch("/address/submit", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // Search known streets (for autocomplete)
  async searchStreets(query: string): Promise<{
    success: boolean;
    streets: { streetName: string; suburb: string; postcode: string; council: string }[];
  }> {
    return this.fetch(`/address/streets?q=${encodeURIComponent(query)}`);
  }

  // Get suburbs list
  async getSuburbs(): Promise<{ success: boolean; suburbs: string[] }> {
    return this.fetch("/address/suburbs");
  }

  // Get data coverage stats
  async getStats(): Promise<{ success: boolean } & DataStats> {
    return this.fetch("/address/stats");
  }

  // Get street collection by ID
  async getStreetCollection(id: string): Promise<{
    success: boolean;
    collection: StreetCollectionData;
    error?: string;
  }> {
    return this.fetch(`/address/collection/${id}`);
  }

  // Collection endpoints
  async getCollections(
    streetCollectionId: string | number,
    startDate?: string,
    endDate?: string
  ): Promise<CollectionCalendarResponse> {
    let url = `/collection/${streetCollectionId}`;
    const params = new URLSearchParams();
    if (startDate) params.append("start", startDate);
    if (endDate) params.append("end", endDate);
    if (params.toString()) url += `?${params.toString()}`;

    return this.fetch(url);
  }

  async getNextCollection(streetCollectionId: string | number): Promise<{
    success: boolean;
    streetCollection: StreetCollectionData;
    nextCollection: any;
  }> {
    return this.fetch(`/collection/${streetCollectionId}/next`);
  }

  // Subscription endpoints
  async getVapidKey(): Promise<{ success: boolean; publicKey: string; error?: string }> {
    return this.fetch("/subscription/vapid-key");
  }

  async createSubscription(data: {
    streetCollectionId: string | number;
    streetNumber: string;
    subscription: PushSubscriptionJSON;
    reminderTime: ReminderTime;
  }): Promise<{ success: boolean; subscriptionId?: string; error?: string }> {
    return this.fetch("/subscription", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateSubscription(
    id: string,
    data: { reminderTime?: ReminderTime; enabled?: boolean }
  ): Promise<{ success: boolean }> {
    return this.fetch(`/subscription/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteSubscription(id: string): Promise<{ success: boolean }> {
    return this.fetch(`/subscription/${id}`, {
      method: "DELETE",
    });
  }

  async getSubscriptionStatus(
    streetCollectionId: string | number,
    endpoint?: string
  ): Promise<{
    success: boolean;
    hasSubscription: boolean;
    subscription: {
      id: string;
      streetNumber: string;
      reminderTime: ReminderTime;
      enabled: boolean;
    } | null;
  }> {
    let url = `/subscription/status/${streetCollectionId}`;
    if (endpoint) url += `?endpoint=${encodeURIComponent(endpoint)}`;
    return this.fetch(url);
  }

  async testNotification(
    subscriptionId: string
  ): Promise<{ success: boolean; message?: string; error?: string }> {
    return this.fetch(`/subscription/test/${subscriptionId}`, {
      method: "POST",
    });
  }

  // Calendar endpoints
  getCalendarDownloadUrl(
    streetCollectionId: string | number,
    streetNumber?: string,
    months = 12
  ): string {
    let url = `${API_BASE}/calendar/${streetCollectionId}/ics?months=${months}`;
    if (streetNumber) url += `&streetNumber=${encodeURIComponent(streetNumber)}`;
    return url;
  }

  async getGoogleCalendarUrls(
    streetCollectionId: string | number,
    streetNumber?: string
  ): Promise<{ success: boolean; events: any[] }> {
    let url = `/calendar/${streetCollectionId}/google`;
    if (streetNumber) url += `?streetNumber=${encodeURIComponent(streetNumber)}`;
    return this.fetch(url);
  }

  async getOutlookCalendarUrls(
    streetCollectionId: string | number,
    streetNumber?: string
  ): Promise<{ success: boolean; events: any[] }> {
    let url = `/calendar/${streetCollectionId}/outlook`;
    if (streetNumber) url += `?streetNumber=${encodeURIComponent(streetNumber)}`;
    return this.fetch(url);
  }
}

export const api = new Api();
