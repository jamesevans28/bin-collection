import type {
  GeocodedAddress,
  StreetCollectionData,
  CollectionEvent,
  AddressSearchResult,
  AddressInferenceDetails,
} from "../../shared/types.js";

export type SearchResultAddress = AddressSearchResult;

// Active subscription for display on home page
export interface ActiveSubscription {
  id: string;
  streetCollectionId: string;
  streetName: string;
  suburb: string;
  streetNumber: string;
  collectionDay: string;
  reminderTime: string; // Time in HH:MM format e.g. "18:00", "20:00"
  enabled: boolean;
}

export interface AppState {
  // Search
  searchQuery: string;
  searchResults: SearchResultAddress[];

  // Selected address (what user searched for)
  selectedAddress: GeocodedAddress | null;
  streetNumber: string;

  // Street collection data (if available)
  streetCollection: StreetCollectionData | null;
  collections: CollectionEvent[];
  nextCollection: CollectionEvent | null;

  // Subscription for current view
  subscription: {
    id: string;
    reminderTime: string;
    enabled: boolean;
  } | null;

  // Active subscriptions for home page display
  activeSubscriptions: ActiveSubscription[];

  // UI state
  loading: boolean;
  error: string | null;
  inferenceContext: AddressInferenceDetails | null;
  pendingHouseNumberAddress: SearchResultAddress | null;

  // View modes
  showSubmitForm: boolean;
  showManualAddressForm: boolean;
  showSuccessModal: boolean;
  showNotificationSettings: boolean;

  // For verification flow
  isVerificationMode: boolean;
  prefillData:
    | (Partial<StreetCollectionData> & { streetCollectionId?: string; streetNumber?: string })
    | null;
}

type Listener = () => void;

export class Store {
  private state: AppState;
  private listeners: Listener[] = [];

  constructor() {
    this.state = {
      searchQuery: "",
      searchResults: [],
      selectedAddress: null,
      streetNumber: "",
      streetCollection: null,
      collections: [],
      nextCollection: null,
      subscription: null,
      activeSubscriptions: [],
      loading: false,
      error: null,
      showSubmitForm: false,
      showManualAddressForm: false,
      showSuccessModal: false,
      showNotificationSettings: false,
      isVerificationMode: false,
      prefillData: null,
      inferenceContext: null,
      pendingHouseNumberAddress: null,
    };

    // Load active subscriptions from localStorage
    this.loadActiveSubscriptions();
  }

  getState(): AppState {
    return this.state;
  }

  setState(partial: Partial<AppState>): void {
    this.state = { ...this.state, ...partial };
    this.notify();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }

  // Load subscriptions from localStorage
  private loadActiveSubscriptions(): void {
    try {
      const stored = localStorage.getItem("bin-reminder-subscriptions");
      if (stored) {
        this.state.activeSubscriptions = JSON.parse(stored);
      }
    } catch (e) {
      console.error("Failed to load subscriptions from localStorage");
    }
  }

  // Save a new subscription to localStorage
  addActiveSubscription(sub: ActiveSubscription): void {
    const existing = this.state.activeSubscriptions.findIndex(
      (s) => s.streetCollectionId === sub.streetCollectionId
    );

    if (existing >= 0) {
      this.state.activeSubscriptions[existing] = sub;
    } else {
      this.state.activeSubscriptions.push(sub);
    }

    localStorage.setItem(
      "bin-reminder-subscriptions",
      JSON.stringify(this.state.activeSubscriptions)
    );
    this.notify();
  }

  // Remove a subscription from localStorage
  removeActiveSubscription(streetCollectionId: string): void {
    this.state.activeSubscriptions = this.state.activeSubscriptions.filter(
      (s) => s.streetCollectionId !== streetCollectionId
    );
    localStorage.setItem(
      "bin-reminder-subscriptions",
      JSON.stringify(this.state.activeSubscriptions)
    );
    this.notify();
  }

  // Save current state of activeSubscriptions to localStorage
  saveActiveSubscriptions(): void {
    localStorage.setItem(
      "bin-reminder-subscriptions",
      JSON.stringify(this.state.activeSubscriptions)
    );
    this.notify();
  }
}

// Singleton instance for global access
let storeInstance: Store | null = null;

// Type for prefill data
type PrefillData =
  | (Partial<StreetCollectionData> & { streetCollectionId?: string; streetNumber?: string })
  | null;

// Helper to get/create store singleton (used by components that need direct access)
export const store = {
  get showSuccessModal() {
    return storeInstance?.getState().showSuccessModal ?? false;
  },
  set showSuccessModal(value: boolean) {
    storeInstance?.setState({ showSuccessModal: value });
  },
  get prefillData(): PrefillData {
    return storeInstance?.getState().prefillData ?? null;
  },
  set prefillData(value: PrefillData) {
    storeInstance?.setState({ prefillData: value });
  },
  get activeSubscriptions() {
    return storeInstance?.getState().activeSubscriptions ?? [];
  },
  addActiveSubscription(sub: Omit<ActiveSubscription, "id">) {
    const fullSub: ActiveSubscription = {
      ...sub,
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
    storeInstance?.addActiveSubscription(fullSub);
  },
  removeActiveSubscription(streetCollectionId: string) {
    storeInstance?.removeActiveSubscription(streetCollectionId);
  },
  saveActiveSubscriptions() {
    storeInstance?.saveActiveSubscriptions();
  },
  // Initialize the singleton
  _setInstance(instance: Store) {
    storeInstance = instance;
  },
};
