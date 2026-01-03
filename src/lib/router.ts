import { Store } from "./store";
import { api } from "./api";

type RouteChangeHandler = (route: string) => void;

// Singleton router instance for global navigation
let routerInstance: Router | null = null;

// Global navigation helper
export function navigateTo(path: string): void {
  if (routerInstance) {
    routerInstance.navigate(path);
  } else {
    // Fallback to direct navigation
    window.location.href = path;
  }
}

export class Router {
  private store: Store;
  private currentRoute: string = "/";
  private handlers: RouteChangeHandler[] = [];

  constructor(store: Store) {
    this.store = store;
    routerInstance = this;

    // Handle browser back/forward
    window.addEventListener("popstate", () => {
      this.handleRouteChange();
    });
  }

  init(): void {
    this.handleRouteChange();
  }

  getCurrentRoute(): string {
    return this.currentRoute;
  }

  navigate(path: string): void {
    if (path !== this.currentRoute) {
      window.history.pushState(null, "", path);
      this.handleRouteChange();
    }
  }

  onRouteChange(handler: RouteChangeHandler): void {
    this.handlers.push(handler);
  }

  private async handleRouteChange(): Promise<void> {
    const path = window.location.pathname;
    this.currentRoute = path;

    // Parse route and load data if needed
    const addressMatch = path.match(/^\/address\/([a-zA-Z0-9]+)$/);
    const collectionMatch = path.match(/^\/collection\/([a-zA-Z0-9]+)$/);

    if (addressMatch || collectionMatch) {
      const addressId = (addressMatch || collectionMatch)![1];
      await this.loadAddressData(addressId);
    } else if (!path.startsWith("/address/")) {
      // Reset to home state only if not on an address route (dynamic routes like /address/suburb/street)
      this.store.setState({
        selectedAddress: null,
        collections: [],
        nextCollection: null,
        subscription: null,
      });
    }

    // Notify handlers
    this.handlers.forEach((handler) => handler(this.currentRoute));
  }

  private async loadAddressData(streetCollectionId: string): Promise<void> {
    this.store.setState({ loading: true });

    try {
      // Get collection schedule (includes street collection data)
      const collectionResponse = await api.getCollections(streetCollectionId);

      if (!collectionResponse.success || !collectionResponse.streetCollection) {
        this.navigate("/");
        return;
      }

      this.store.setState({
        streetCollection: collectionResponse.streetCollection,
        collections: collectionResponse.collections || [],
        nextCollection: collectionResponse.nextCollection || null,
        loading: false,
      });

      // Check subscription status
      const subStatus = await api.getSubscriptionStatus(streetCollectionId);
      if (subStatus.success && subStatus.hasSubscription) {
        this.store.setState({ subscription: subStatus.subscription });
      }
    } catch (err) {
      console.error("Failed to load collection data:", err);
      this.store.setState({ loading: false, error: "Failed to load collection data" });
    }
  }
}
