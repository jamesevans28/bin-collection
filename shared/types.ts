// Bin types - common across Australian councils
export type BinType = "garbage" | "recycling" | "green-waste";

export interface BinInfo {
  type: BinType;
  name: string;
  color: string;
  description: string;
}

export const BIN_INFO: Record<BinType, BinInfo> = {
  garbage: {
    type: "garbage",
    name: "General Waste",
    color: "#dc2626",
    description: "Household rubbish that cannot be recycled",
  },
  recycling: {
    type: "recycling",
    name: "Recycling",
    color: "#eab308",
    description: "Paper, cardboard, bottles, cans, and plastics",
  },
  "green-waste": {
    type: "green-waste",
    name: "Garden Organics",
    color: "#16a34a",
    description: "Garden waste and green materials",
  },
};

// Street side - odd or even house numbers (some streets have different collection days)
export type StreetSide = "odd" | "even" | "all";

// Collection day types
export type CollectionDay = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export const DAY_NAMES: Record<CollectionDay, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
};

export const COLLECTION_DAYS: CollectionDay[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

// Address from external geocoding API (Nominatim/OpenStreetMap)
export interface GeocodedAddress {
  streetNumber: string;
  streetName: string;
  suburb: string;
  postcode: string;
  state: string;
  fullAddress: string;
  lat?: number;
  lng?: number;
}

// Street collection data - crowdsourced
export interface StreetCollectionData {
  id: string;
  streetName: string;
  suburb: string;
  postcode: string;
  state: string;
  council?: string;
  streetSide: StreetSide;
  numberRangeStart?: number;
  numberRangeEnd?: number;
  collectionDay: CollectionDay;
  // Support 4 weeks of data for any council pattern
  week1Bins: BinType[];
  week2Bins: BinType[];
  week3Bins?: BinType[]; // defaults to week1 pattern
  week4Bins?: BinType[]; // defaults to week2 pattern
  verificationCount: number;
  lastVerifiedAt?: string;
  isVerified: boolean; // true if has 2+ verifications
}

export type InferenceConfidence = "high" | "low";
export type InferenceType = "auto-confirmed" | "neighbor-suggestion";

export interface AddressInferenceDetails {
  type: InferenceType;
  message: string;
  supportingAddresses: string[];
  confidence: InferenceConfidence;
}

export interface AddressSearchResult extends GeocodedAddress {
  hasCollectionData: boolean;
  collectionData: StreetCollectionData | null;
  needsConfirmation?: boolean;
  inferenceType?: InferenceType;
  inferenceMessage?: string;
  inferenceSupportingAddresses?: string[];
  inferenceConfidence?: InferenceConfidence;
  collectionSource?: "direct" | "inference";
}

// Collection event
export interface CollectionEvent {
  date: string;
  bins: BinType[];
  isToday: boolean;
  isTomorrow: boolean;
  dayOfWeek: CollectionDay;
}

// User subscription for push notifications
export interface Subscription {
  id: string;
  streetCollectionId: string;
  streetNumber: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  reminderTime: ReminderTime;
  enabled: boolean;
}

export type ReminderTime = "evening-before" | "morning-of" | "both";

export const REMINDER_TIME_LABELS: Record<ReminderTime, string> = {
  "evening-before": "Evening before (6:00 PM)",
  "morning-of": "Morning of collection (6:00 AM)",
  both: "Both reminders",
};

// API request/response types
export interface AddressSearchRequest {
  query: string;
}

export interface AddressSearchResponse {
  success: boolean;
  addresses: GeocodedAddress[];
  error?: string;
}

export interface StreetLookupRequest {
  streetName: string;
  suburb: string;
  streetSide: StreetSide;
}

export interface StreetLookupResponse {
  success: boolean;
  found: boolean;
  streetData?: StreetCollectionData;
  error?: string;
}

export interface SubmitStreetDataRequest {
  streetNumber: string;
  streetName: string;
  suburb: string;
  postcode: string;
  state?: string;
  collectionDay: CollectionDay;
  // 4 weeks of bin data
  week1Bins: BinType[];
  week2Bins: BinType[];
  week3Bins?: BinType[];
  week4Bins?: BinType[];
  userIdentifier?: string;
}

export interface SubmitStreetDataResponse {
  success: boolean;
  streetCollectionId?: string;
  isNewEntry?: boolean;
  message?: string;
  error?: string;
}

export interface CollectionCalendarRequest {
  streetCollectionId: string;
  startDate?: string;
  endDate?: string;
}

export interface CollectionCalendarResponse {
  success: boolean;
  streetCollection?: StreetCollectionData;
  collections: CollectionEvent[];
  nextCollection: CollectionEvent | null;
  error?: string;
}

export interface SubscriptionRequest {
  streetCollectionId: string;
  streetNumber: string;
  subscription: PushSubscriptionJSON;
  reminderTime: ReminderTime;
}

export interface SubscriptionResponse {
  success: boolean;
  subscriptionId?: string;
  error?: string;
}

// Reference calendar data for councils (optional - for calculating week patterns)
export interface CalendarReferenceData {
  referenceDate: string; // A known date
  referenceWeek: 1 | 2 | 3 | 4; // Which week of the rotation
  holidays?: {
    date: string;
    name: string;
    collectionDelay: number;
  }[];
}

// Data coverage stats
export interface DataStats {
  totalStreets: number;
  totalSuburbs: number;
  totalVerifications: number;
}
