import { Header } from "./components/Header.js";
import { Hero } from "./components/Hero.js";
import { SearchSection } from "./components/SearchSection.js";
import { ManualAddressForm } from "./components/ManualAddressForm.js";
import { AddressPage } from "./pages/AddressPage.js";
import { Features } from "./components/Features.js";
import { Footer } from "./components/Footer.js";
import { NotificationBanner } from "./components/NotificationBanner.js";
import { HowItWorksPage } from "./pages/HowItWorksPage.js";
import { TermsPage } from "./pages/TermsPage.js";
import { PrivacyPage } from "./pages/PrivacyPage.js";
import { ContactPage, attachContactFormListener } from "./pages/ContactPage.js";
import {
  NotificationManagementPage,
  setupNotificationManagementListeners,
} from "./pages/NotificationManagementPage.js";
import { SuccessModal, setupSuccessModalListeners } from "./components/SuccessModal.js";
import {
  ActiveSubscriptionsCard,
  setupActiveSubscriptionsListeners,
} from "./components/ActiveSubscriptionsCard.js";
import { AdPlaceholder } from "./components/AdPlaceholder.js";
import { Router } from "./lib/router.js";
import { Store, AppState, SearchResultAddress, store } from "./lib/store.js";
import { api } from "./lib/api.js";
import type { GeocodedAddress, BinType, CollectionDay } from "../shared/types.js";

export class App {
  private root: HTMLElement | null = null;
  private store: Store;
  private router: Router;
  private notificationBanner: NotificationBanner;
  private searchInputValue: string = ""; // Keep search query local to avoid re-render on every keystroke
  private lastRenderedView: string = "";
  private activeResultIndex: number = -1;

  constructor() {
    this.store = new Store();
    // Set the global store instance
    store._setInstance(this.store);
    this.router = new Router(this.store);
    this.notificationBanner = new NotificationBanner();

    // Listen for app re-render events
    window.addEventListener("app:rerender", () => this.render());

    // Handle route changes
    this.router.onRouteChange(() => this.render());

    // Handle store changes - but skip render if only search results changed
    this.store.subscribe(() => this.handleStateChange());
  }

  private handleStateChange(): void {
    const state = this.store.getState();
    const currentView = this.getCurrentViewKey(state);

    // Only do full re-render if the view changed
    if (currentView !== this.lastRenderedView) {
      this.render();
    } else if (state.pendingHouseNumberAddress || this.lastRenderedView === "home-with-prompt") {
      // If house number prompt state changed, do full re-render
      this.render();
    } else {
      // Just update the search results without re-rendering everything
      this.updateSearchResults(state);
    }
  }

  private getCurrentViewKey(state: AppState): string {
    if (state.selectedAddress) {
      if (state.showSubmitForm || state.isVerificationMode) return "submit";
      if (state.streetCollection || state.loading) return "address";
      return "address"; // Default to address view for any selected address
    }
    // If we have a pending house number prompt, consider it part of home view
    return state.pendingHouseNumberAddress ? "home-with-prompt" : "home";
  }

  private updateSearchResults(state: AppState): void {
    // Find the results container and update just that part
    const resultsContainer = document.querySelector(".search-box__results-container");
    if (resultsContainer) {
      resultsContainer.innerHTML = this.renderSearchResults(state);
      this.attachResultListeners();
    }
  }

  mount(selector: string): void {
    this.root = document.querySelector(selector);
    if (!this.root) {
      throw new Error(`Element not found: ${selector}`);
    }

    // Initialize router (parse current URL)
    this.router.init();

    // Initial render
    this.render();
  }

  private renderSearchResults(state: AppState): string {
    if (state.loading) {
      return `
        <div class="search-results">
          <div class="search-loading">
            <div class="spinner"></div>
            <span>Searching addresses...</span>
          </div>
        </div>
      `;
    }

    if (state.error && state.searchResults.length === 0) {
      return `
        <div class="search-results">
          <div class="search-empty">
            <p class="search-empty__text">${this.escapeHtml(state.error)}</p>
            <button type="button" id="add-address-manually" class="btn btn--primary">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Add Your Address Manually
            </button>
          </div>
        </div>
      `;
    }

    if (state.searchResults.length === 0) {
      return "";
    }

    return `
      <div class="search-results">
        <div class="search-results__list">
          ${state.searchResults
            .map((address) => {
              return `
              <div class="search-result" 
                   data-address='${this.escapeAttr(JSON.stringify(address))}' 
                   role="button" 
                   tabindex="0">
                <div class="search-result__content">
                  <span class="search-result__address">${this.escapeHtml(
                    address.fullAddress
                  )}</span>
                  <span class="search-result__meta">
                    ${this.escapeHtml(address.suburb)}, ${this.escapeHtml(
                address.state
              )} ${this.escapeHtml(address.postcode)}
                  </span>
                </div>
                <span class="search-result__cta">View details →</span>
              </div>
            `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  private escapeHtml(text: string): string {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  private escapeAttr(text: string): string {
    return text.replace(/'/g, "&#39;").replace(/"/g, "&quot;");
  }

  private render(): void {
    if (!this.root) return;

    const state = this.store.getState();
    const route = this.router.getCurrentRoute();

    this.lastRenderedView = this.getCurrentViewKey(state);

    this.root.innerHTML = `
      ${Header()}
      <main>
        ${this.renderRoute(route, state)}
      </main>
      ${Footer()}
      ${SuccessModal()}
    `;

    // Attach notification banner to body
    this.notificationBanner.mount();

    // Attach event listeners
    this.attachEventListeners(state);

    // Attach nav link listeners for SPA navigation
    this.attachNavListeners();

    // Attach contact form listener if on contact page
    if (this.router.getCurrentRoute() === "/contact") {
      attachContactFormListener();
    }

    // Attach notification management listeners if on notifications page
    if (this.router.getCurrentRoute() === "/notifications") {
      setupNotificationManagementListeners();
    }

    // Attach active subscriptions listeners (home page)
    setupActiveSubscriptionsListeners();

    // Attach success modal listeners
    setupSuccessModalListeners();

    // Restore search input value if on home view
    if (this.lastRenderedView === "home") {
      const searchInput = document.getElementById("address-search") as HTMLInputElement;
      if (searchInput && this.searchInputValue) {
        searchInput.value = this.searchInputValue;
      }
    }
  }

  private attachNavListeners(): void {
    // Handle all internal navigation links
    document.querySelectorAll("a[data-nav]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const href = link.getAttribute("href");
        if (href) {
          this.router.navigate(href);
        }
      });
    });

    // Handle back links
    document.querySelectorAll(".back-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const href = link.getAttribute("href");
        if (href) {
          this.router.navigate(href);
        }
      });
    });
  }

  private renderRoute(_route: string, state: AppState): string {
    // Static pages
    if (_route === "/how-it-works") {
      return HowItWorksPage();
    }
    if (_route === "/terms") {
      return TermsPage();
    }
    if (_route === "/privacy") {
      return PrivacyPage();
    }
    if (_route === "/contact") {
      return ContactPage();
    }
    if (_route === "/notifications") {
      return NotificationManagementPage();
    }

    // Show manual address form
    if (state.showManualAddressForm) {
      return `
        ${Hero({
          title: "Add Your Address",
          subtitle: "Enter your address details to set up bin collection reminders",
        })}
        ${ManualAddressForm({
          loading: state.loading,
          error: state.error,
        })}
      `;
    }

    // If we have a selected address (with or without collection data), show address page
    if (state.selectedAddress) {
      const needsConfirmation =
        state.showSubmitForm ||
        state.isVerificationMode ||
        (state.streetCollection && !state.streetCollection.isVerified);

      return AddressPage({
        address: state.selectedAddress,
        streetCollection: state.streetCollection,
        collections: state.collections,
        nextCollection: state.nextCollection,
        subscription: state.subscription,
        inferenceContext: state.inferenceContext,
        needsConfirmation: !!needsConfirmation,
        loading: state.loading,
        error: state.error,
      });
    }

    // Default home view
    return `
      ${Hero({
        title: "Never Miss Your Bin Day Again",
        subtitle:
          "Get personalized bin collection reminders for anywhere in Australia. Know exactly which bins to put out and when.",
      })}
      <section class="search-section">
        <div class="container">
          ${ActiveSubscriptionsCard()}
          ${SearchSection({
            query: state.searchQuery,
            results: state.searchResults,
            loading: state.loading,
            error: state.error,
          })}
          ${this.renderHouseNumberPrompt(state)}
        </div>
      </section>
      ${AdPlaceholder("leaderboard")}
      ${Features()}
    `;
  }

  private renderHouseNumberPrompt(state: AppState): string {
    const pending = state.pendingHouseNumberAddress;
    if (!pending) {
      return "";
    }

    const streetLine = `${this.escapeHtml(pending.streetName)}, ${this.escapeHtml(
      pending.suburb
    )} ${this.escapeHtml(pending.state)} ${this.escapeHtml(pending.postcode)}`;

    return `
      <div class="house-number-card" id="house-number-card">
        <div class="house-number-card__content">
          <div>
            <h3 class="house-number-card__title">Add your house number</h3>
            <p class="house-number-card__subtitle">We need your exact number on ${streetLine} to confirm the schedule.</p>
          </div>
          <form id="house-number-form" class="house-number-form">
            <label for="house-number-input" class="form-label">House number</label>
            <div class="house-number-input-group">
              <input
                type="text"
                id="house-number-input"
                name="houseNumber"
                class="input"
                inputmode="numeric"
                pattern="^[0-9A-Za-z/\\- ]+$"
                placeholder="e.g. 19"
                required
              />
              <button type="submit" class="btn btn--primary">Continue</button>
            </div>
            <button type="button" class="btn btn--ghost house-number-cancel" id="cancel-house-number">Cancel</button>
          </form>
        </div>
      </div>
    `;
  }

  private attachEventListeners(state: AppState): void {
    // Search input - use local state to avoid re-render on every keystroke
    const searchInput = document.getElementById("address-search") as HTMLInputElement;
    if (searchInput) {
      let debounceTimer: number;

      searchInput.addEventListener("input", (e) => {
        const query = (e.target as HTMLInputElement).value;
        this.searchInputValue = query; // Store locally
        this.clearResultHighlight();

        clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(() => {
          if (query.length >= 3) {
            this.searchAddresses(query);
          } else {
            this.store.setState({ searchResults: [], error: null });
          }
        }, 300);
      });

      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          this.focusResultAt(0);
        } else if (e.key === "Enter") {
          clearTimeout(debounceTimer);
          if (this.searchInputValue.length >= 3) {
            this.searchAddresses(this.searchInputValue);
          }
        }
      });
    }

    // Search button
    const searchButton = document.getElementById("search-button");
    if (searchButton) {
      searchButton.addEventListener("click", () => {
        if (this.searchInputValue.length >= 3) {
          this.searchAddresses(this.searchInputValue);
        }
      });
    }

    // Add address manually button
    const addManuallyButton = document.getElementById("add-address-manually");
    if (addManuallyButton) {
      addManuallyButton.addEventListener("click", () => {
        this.showManualAddressForm();
      });
    }

    // Manual address form
    const manualAddressForm = document.getElementById("manual-address-form") as HTMLFormElement;
    if (manualAddressForm) {
      manualAddressForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.handleManualAddress(manualAddressForm);
      });
    }

    // Cancel manual address
    const cancelManualAddress = document.getElementById("cancel-manual-address");
    if (cancelManualAddress) {
      cancelManualAddress.addEventListener("click", () => {
        this.resetToSearch();
      });
    }

    // Attach result listeners
    this.attachResultListeners();

    const houseNumberForm = document.getElementById("house-number-form") as HTMLFormElement | null;
    if (houseNumberForm) {
      const houseNumberInput = document.getElementById(
        "house-number-input"
      ) as HTMLInputElement | null;
      houseNumberInput?.focus();
      houseNumberForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.handleHouseNumberSubmit(houseNumberForm);
      });
    }

    const cancelHouseNumber = document.getElementById("cancel-house-number");
    if (cancelHouseNumber) {
      cancelHouseNumber.addEventListener("click", () => {
        this.cancelHouseNumberPrompt();
      });
    }

    // Back button
    const backButton = document.getElementById("back-button");
    if (backButton) {
      backButton.addEventListener("click", () => {
        this.resetToSearch();
      });
    }

    // Back to search from submit form
    const backToSearch = document.getElementById("back-to-search");
    if (backToSearch) {
      backToSearch.addEventListener("click", () => {
        this.resetToSearch();
      });
    }

    // Address schedule form (in AddressPage)
    const addressScheduleForm = document.getElementById("address-schedule-form") as HTMLFormElement;
    if (addressScheduleForm) {
      addressScheduleForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.handleSubmitStreet(addressScheduleForm);
      });
    }

    // Report incorrect schedule
    const reportIncorrect = document.getElementById("report-incorrect");
    if (reportIncorrect) {
      reportIncorrect.addEventListener("click", () => {
        this.handleReportIncorrect();
      });
    }

    // Toggle notifications
    const toggleNotifications = document.getElementById("toggle-notifications") as HTMLInputElement;
    if (toggleNotifications) {
      toggleNotifications.addEventListener("change", () => {
        this.handleToggleNotifications(toggleNotifications.checked);
      });
    }

    // Submit street form (legacy - for backwards compatibility)
    const submitForm = document.getElementById("submit-street-form") as HTMLFormElement;
    if (submitForm) {
      // Update week 1 label when collection day is selected
      const dayRadios = submitForm.querySelectorAll('input[name="collectionDay"]');
      const week1Label = document.getElementById("week-1-date-label");

      dayRadios.forEach((radio) => {
        radio.addEventListener("change", (e) => {
          const input = e.target as HTMLInputElement;
          if (week1Label && input.checked) {
            const dayName = input.getAttribute("data-day") || "";
            const dateStr = input.getAttribute("data-date") || "";
            week1Label.textContent = ` - Starting next ${dayName}, ${dateStr}`;
          }
        });
      });

      submitForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.handleSubmitStreet(submitForm);
      });
    }

    // Enable notifications button
    const notifyButton = document.getElementById("enable-notifications");
    if (notifyButton) {
      notifyButton.addEventListener("click", () => {
        const collectionId = notifyButton.getAttribute("data-collection-id");
        if (collectionId) {
          this.enableNotifications(collectionId);
        }
      });
    }

    // Download calendar button
    const calendarButton = document.getElementById("download-calendar");
    if (calendarButton) {
      calendarButton.addEventListener("click", () => {
        const collectionId = calendarButton.getAttribute("data-collection-id");
        const streetNumber = calendarButton.getAttribute("data-street-number") || "";
        if (collectionId) {
          this.downloadCalendar(collectionId, streetNumber);
        }
      });
    }

    // Share buttons
    const shareWhatsApp = document.getElementById("share-whatsapp");
    if (shareWhatsApp && state.streetCollection) {
      const fullAddress = state.streetNumber
        ? `${state.streetNumber} ${state.streetCollection.streetName}, ${state.streetCollection.suburb}`
        : `${state.streetCollection.streetName}, ${state.streetCollection.suburb}`;
      const shareText = encodeURIComponent(
        `Check your bin collection schedule for ${fullAddress}: ${window.location.href}`
      );
      shareWhatsApp.setAttribute("href", `https://wa.me/?text=${shareText}`);
    }

    const shareCopy = document.getElementById("share-copy");
    if (shareCopy) {
      shareCopy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          this.notificationBanner.show("Link copied to clipboard!", "success");
        } catch (err) {
          this.notificationBanner.show("Failed to copy link", "error");
        }
      });
    }

    // Native share button
    const shareNative = document.getElementById("share-native");
    if (shareNative && navigator.share) {
      shareNative.style.display = "inline-flex";
      shareNative.addEventListener("click", async () => {
        if (state.streetCollection) {
          try {
            await navigator.share({
              title: "Bin Collection Schedule",
              text: `Check bin collection dates for ${state.streetCollection.suburb}`,
              url: window.location.href,
            });
          } catch (err) {
            // User cancelled or share failed
          }
        }
      });
    }
  }

  private resetToSearch(): void {
    this.store.setState({
      selectedAddress: null,
      streetNumber: "",
      streetCollection: null,
      collections: [],
      nextCollection: null,
      subscription: null,
      showSubmitForm: false,
      showManualAddressForm: false,
      error: null,
      inferenceContext: null,
      pendingHouseNumberAddress: null,
    });
    this.router.navigate("/");
  }

  private showManualAddressForm(): void {
    this.store.setState({
      showManualAddressForm: true,
      searchResults: [],
      error: null,
      inferenceContext: null,
      pendingHouseNumberAddress: null,
    });
    this.router.navigate("/add-address");
  }

  private handleManualAddress(form: HTMLFormElement): void {
    const formData = new FormData(form);

    const streetNumber = (formData.get("streetNumber") as string)?.trim();
    const streetName = (formData.get("streetName") as string)?.trim();
    const suburb = (formData.get("suburb") as string)?.trim();
    const postcode = (formData.get("postcode") as string)?.trim();
    const state = (formData.get("state") as string)?.trim();

    if (!streetNumber || !streetName || !suburb || !postcode || !state) {
      this.store.setState({
        error: "Please fill in all required fields",
      });
      return;
    }

    // Create a geocoded address from manual entry
    const fullAddress = `${streetNumber} ${streetName}, ${suburb} ${state} ${postcode}`;
    const geocodedAddress: GeocodedAddress = {
      streetNumber,
      streetName,
      suburb,
      postcode,
      state,
      fullAddress,
      lat: 0, // We don't have exact coordinates from manual entry
      lng: 0,
    };

    // Show the submit form for this address
    this.store.setState({
      selectedAddress: geocodedAddress,
      streetNumber,
      showManualAddressForm: false,
      showSubmitForm: true,
      error: null,
      inferenceContext: null,
      pendingHouseNumberAddress: null,
    });

    this.router.navigate("/add-street");
  }

  private async handleHouseNumberSubmit(form: HTMLFormElement): Promise<void> {
    const input = form.querySelector<HTMLInputElement>("input[name='houseNumber']");
    if (!input) return;

    const value = input.value.trim();
    if (!value) {
      input.focus();
      return;
    }

    const pending = this.store.getState().pendingHouseNumberAddress;
    if (!pending) {
      return;
    }

    const normalized = value.replace(/\s+/g, "");
    const updatedAddress: SearchResultAddress = {
      ...pending,
      streetNumber: normalized,
      fullAddress: `${normalized} ${pending.streetName}, ${pending.suburb}, ${pending.state} ${pending.postcode}`,
    };

    // Clear the prompt and search for collection data
    this.store.setState({ pendingHouseNumberAddress: null, loading: true });

    try {
      // Search for collection data for this specific address
      const response = await api.lookupAddress(
        normalized,
        pending.streetName,
        pending.suburb,
        pending.postcode
      );

      if (response.success && response.found && response.collectionData) {
        // Found collection data - update the address with it
        updatedAddress.hasCollectionData = true;
        updatedAddress.collectionData = response.collectionData;
        updatedAddress.needsConfirmation = !response.collectionData.isVerified;
      }

      this.store.setState({ loading: false });
      await this.selectAddress(updatedAddress);
    } catch (err) {
      console.error("Error looking up address:", err);
      this.store.setState({ loading: false });
      await this.selectAddress(updatedAddress);
    }
  }

  private cancelHouseNumberPrompt(): void {
    this.store.setState({ pendingHouseNumberAddress: null });
  }

  private async searchAddresses(query: string): Promise<void> {
    this.store.setState({ loading: true, error: null, pendingHouseNumberAddress: null });

    try {
      const response = await api.searchAddresses(query);
      if (response.success) {
        this.store.setState({
          searchResults: response.addresses,
          loading: false,
          error:
            response.addresses.length === 0
              ? "No addresses found. Try a different search or check spelling."
              : null,
          pendingHouseNumberAddress: null,
        });
      } else {
        this.store.setState({
          searchResults: [],
          loading: false,
          error: response.error || "Search failed",
          pendingHouseNumberAddress: null,
        });
      }
    } catch (err) {
      this.store.setState({
        searchResults: [],
        loading: false,
        error: "Failed to search addresses. Please try again.",
        pendingHouseNumberAddress: null,
      });
    }
  }

  private attachResultListeners(): void {
    const resultElements = this.getResultElements();

    resultElements.forEach((item, index) => {
      const addressJson = item.getAttribute("data-address");
      if (!addressJson) {
        return;
      }

      let address: SearchResultAddress | null = null;
      try {
        address = JSON.parse(addressJson) as SearchResultAddress;
      } catch (e) {
        console.error("Failed to parse address data");
        return;
      }

      item.addEventListener("click", () => {
        if (address) {
          this.selectAddress(address);
        }
      });

      item.addEventListener("keydown", (event) => {
        if (address) {
          this.handleResultKeyboardNavigation(event, address, index);
        }
      });

      item.addEventListener("focus", () => {
        this.highlightResultIndex(index, false);
      });
    });

    this.clearResultHighlight();
  }

  private getResultElements(): HTMLElement[] {
    return Array.from(document.querySelectorAll<HTMLElement>("[data-address]"));
  }

  private clearResultHighlight(): void {
    this.activeResultIndex = -1;
    this.getResultElements().forEach((el) => {
      el.classList.remove("search-result--focused");
      el.removeAttribute("aria-selected");
    });
  }

  private highlightResultIndex(index: number, focusElement: boolean): void {
    const results = this.getResultElements();
    if (results.length === 0) {
      this.activeResultIndex = -1;
      return;
    }

    const clampedIndex = Math.max(0, Math.min(index, results.length - 1));
    this.activeResultIndex = clampedIndex;
    results.forEach((el, idx) => {
      if (idx === clampedIndex) {
        el.classList.add("search-result--focused");
        el.setAttribute("aria-selected", "true");
        if (focusElement) {
          el.focus();
        }
      } else {
        el.classList.remove("search-result--focused");
        el.removeAttribute("aria-selected");
      }
    });
  }

  private focusResultAt(index: number): void {
    const results = this.getResultElements();
    if (results.length === 0) {
      this.activeResultIndex = -1;
      return;
    }

    if (index < 0) {
      this.clearResultHighlight();
      const input = document.getElementById("address-search") as HTMLInputElement | null;
      input?.focus();
      return;
    }

    this.highlightResultIndex(index, true);
  }

  private handleResultKeyboardNavigation(
    event: KeyboardEvent,
    address: SearchResultAddress,
    currentIndex: number
  ): void {
    const baseIndex = this.activeResultIndex >= 0 ? this.activeResultIndex : currentIndex;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.focusResultAt(baseIndex + 1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (baseIndex <= 0) {
        this.focusResultAt(-1);
      } else {
        this.focusResultAt(baseIndex - 1);
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      this.selectAddress(address);
    }
  }

  private async selectAddress(
    searchResult: SearchResultAddress,
    options?: { mode?: "accept" | "verify" }
  ): Promise<void> {
    if (!searchResult.streetNumber || !searchResult.streetNumber.toString().trim()) {
      this.clearResultHighlight();
      this.store.setState({
        pendingHouseNumberAddress: searchResult,
        error: null,
      });
      return;
    }

    if (this.store.getState().pendingHouseNumberAddress) {
      this.store.setState({ pendingHouseNumberAddress: null });
    }

    const geocodedAddress: GeocodedAddress = {
      streetNumber: searchResult.streetNumber,
      streetName: searchResult.streetName,
      suburb: searchResult.suburb,
      postcode: searchResult.postcode,
      state: searchResult.state,
      fullAddress: searchResult.fullAddress,
      lat: searchResult.lat,
      lng: searchResult.lng,
    };

    const inferenceContext = this.buildInferenceContext(searchResult);

    // If we have collection data
    if (searchResult.hasCollectionData && searchResult.collectionData) {
      const requiresVerification =
        options?.mode === "verify" ||
        searchResult.needsConfirmation ||
        !searchResult.collectionData.isVerified;

      // Always navigate to address page - it handles both verified and unverified states
      this.store.setState({
        selectedAddress: geocodedAddress,
        streetNumber: searchResult.streetNumber,
        streetCollection: searchResult.collectionData, // Always set the collection data
        searchResults: [],
        searchQuery: "",
        showSubmitForm: requiresVerification,
        isVerificationMode: requiresVerification,
        prefillData: requiresVerification
          ? {
              ...searchResult.collectionData,
              streetCollectionId: searchResult.collectionData.id,
              streetNumber: searchResult.streetNumber,
            }
          : undefined,
        loading: !requiresVerification,
        error: null,
        inferenceContext,
        collections: [], // Initialize empty array
        nextCollection: null,
      });

      // Update URL
      const urlPath = requiresVerification
        ? `/address/${searchResult.suburb
            .replace(/\s+/g, "-")
            .toLowerCase()}/${searchResult.streetName.replace(/\s+/g, "-").toLowerCase()}`
        : `/address/${searchResult.collectionData.id}`;
      this.router.navigate(urlPath);

      // If verified, fetch full details
      if (!requiresVerification) {
        try {
          // Fetch full collection schedule
          const response = await api.getCollections(searchResult.collectionData.id);
          if (response.success) {
            this.store.setState({
              collections: response.collections,
              nextCollection: response.nextCollection,
              loading: false,
            });
          } else {
            this.store.setState({
              loading: false,
              error: "Failed to load collection schedule",
            });
          }

          // Check subscription status
          const subStatus = await api.getSubscriptionStatus(searchResult.collectionData.id);
          if (subStatus.success && subStatus.hasSubscription) {
            this.store.setState({ subscription: subStatus.subscription });
          }
        } catch (err) {
          console.error("Error loading collections:", err);
          this.store.setState({
            loading: false,
            error: "Failed to load collection schedule",
          });
        }
      }
    } else {
      // No data - show address page with form
      const urlPath = `/address/${searchResult.suburb
        .replace(/\s+/g, "-")
        .toLowerCase()}/${searchResult.streetName.replace(/\s+/g, "-").toLowerCase()}`;

      this.store.setState({
        selectedAddress: geocodedAddress,
        streetNumber: searchResult.streetNumber,
        streetCollection: null,
        searchResults: [],
        searchQuery: "",
        showSubmitForm: true,
        loading: false,
        error: null,
        inferenceContext: null,
      });

      this.router.navigate(urlPath);
    }
  }

  private buildInferenceContext(searchResult: SearchResultAddress): AppState["inferenceContext"] {
    if (!searchResult.inferenceType || !searchResult.inferenceMessage) {
      return null;
    }

    return {
      type: searchResult.inferenceType,
      message: searchResult.inferenceMessage,
      supportingAddresses: searchResult.inferenceSupportingAddresses || [],
      confidence:
        searchResult.inferenceConfidence || (searchResult.needsConfirmation ? "low" : "high"),
    };
  }

  private async handleSubmitStreet(form: HTMLFormElement): Promise<void> {
    const formData = new FormData(form);

    const streetNumber = formData.get("streetNumber") as string;
    const streetName = formData.get("streetName") as string;
    const suburb = formData.get("suburb") as string;
    const postcode = formData.get("postcode") as string;
    const state = formData.get("state") as string;
    const collectionDay = formData.get("collectionDay") as CollectionDay;

    // Get selected bins for all 4 weeks
    const week1Bins: BinType[] = [];
    const week2Bins: BinType[] = [];
    const week3Bins: BinType[] = [];
    const week4Bins: BinType[] = [];

    formData.getAll("week1Bins").forEach((bin) => week1Bins.push(bin as BinType));
    formData.getAll("week2Bins").forEach((bin) => week2Bins.push(bin as BinType));
    formData.getAll("week3Bins").forEach((bin) => week3Bins.push(bin as BinType));
    formData.getAll("week4Bins").forEach((bin) => week4Bins.push(bin as BinType));

    // Validate
    if (!collectionDay) {
      this.store.setState({ error: "Please select your collection day" });
      return;
    }

    if (week1Bins.length === 0) {
      this.store.setState({ error: "Please select at least one bin for Week 1" });
      return;
    }

    if (week2Bins.length === 0) {
      this.store.setState({ error: "Please select at least one bin for Week 2" });
      return;
    }

    this.store.setState({ loading: true, error: null });

    try {
      const response = await api.submitStreetData({
        streetNumber,
        streetName,
        suburb,
        postcode,
        state,
        collectionDay,
        week1Bins,
        week2Bins,
        // Only send week 3/4 if they differ from week 1/2
        week3Bins: week3Bins.length > 0 ? week3Bins : undefined,
        week4Bins: week4Bins.length > 0 ? week4Bins : undefined,
      });

      if (response.success && response.streetCollectionId) {
        // Fetch the new collection data
        const collectionResponse = await api.getCollections(response.streetCollectionId);

        if (collectionResponse.success && collectionResponse.streetCollection) {
          // Store prefill data for potential notification setup
          this.store.setState({
            streetCollection: collectionResponse.streetCollection,
            collections: collectionResponse.collections,
            nextCollection: collectionResponse.nextCollection,
            showSubmitForm: false,
            isVerificationMode: false,
            loading: false,
            showSuccessModal: true,
            prefillData: {
              ...collectionResponse.streetCollection,
              streetCollectionId: response.streetCollectionId,
              streetNumber: streetNumber,
            },
            inferenceContext: null,
          });

          this.router.navigate(`/address/${response.streetCollectionId}`);
        }
      } else {
        this.store.setState({
          loading: false,
          error: response.error || "Failed to submit data",
        });
      }
    } catch (err) {
      this.store.setState({
        loading: false,
        error: "Failed to submit data. Please try again.",
      });
    }
  }

  private async enableNotifications(streetCollectionId: string | number): Promise<void> {
    const state = this.store.getState();
    if (!state.streetCollection) return;

    try {
      // Check if push notifications are supported
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        this.notificationBanner.show(
          "Push notifications are not supported in your browser",
          "error"
        );
        return;
      }

      // Request permission
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        this.notificationBanner.show("Please allow notifications to receive reminders", "error");
        return;
      }

      // Get service worker registration
      const registration = await navigator.serviceWorker.ready;

      // Get VAPID public key
      const vapidResponse = await api.getVapidKey();
      if (!vapidResponse.success) {
        this.notificationBanner.show("Notifications not configured on server", "error");
        return;
      }

      // Subscribe to push
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidResponse.publicKey),
      });

      // Save subscription to server
      const response = await api.createSubscription({
        streetCollectionId,
        streetNumber: state.streetNumber || "",
        subscription: subscription.toJSON(),
        reminderTime: "evening-before",
      });

      if (response.success) {
        this.store.setState({
          subscription: {
            id: response.subscriptionId!,
            reminderTime: "evening-before",
            enabled: true,
          },
        });
        this.notificationBanner.show(
          "Notifications enabled! You'll be reminded before bin day.",
          "success"
        );
      } else {
        this.notificationBanner.show("Failed to enable notifications", "error");
      }
    } catch (err) {
      console.error("Notification error:", err);
      this.notificationBanner.show("Failed to enable notifications", "error");
    }
  }

  private async downloadCalendar(
    streetCollectionId: string | number,
    streetNumber?: string
  ): Promise<void> {
    try {
      window.location.href = api.getCalendarDownloadUrl(streetCollectionId, streetNumber);
      this.notificationBanner.show("Calendar download started", "success");
    } catch (err) {
      this.notificationBanner.show("Failed to download calendar", "error");
    }
  }

  private handleReportIncorrect(): void {
    const state = this.store.getState();
    if (!state.selectedAddress || !state.streetCollection) return;

    // Set to verification mode with current data as prefill
    this.store.setState({
      showSubmitForm: true,
      isVerificationMode: true,
      prefillData: {
        ...state.streetCollection,
        streetCollectionId: state.streetCollection.id,
        streetNumber: state.streetNumber,
      },
    });

    // Scroll to top
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  private async handleToggleNotifications(enabled: boolean): Promise<void> {
    const state = this.store.getState();
    if (!state.streetCollection || !state.subscription) return;

    try {
      if (enabled) {
        // Re-enable existing subscription
        await api.updateSubscription(state.subscription.id, { enabled: true });
        this.store.setState({
          subscription: { ...state.subscription, enabled: true },
        });
        this.notificationBanner.show("Notifications enabled", "success");
      } else {
        // Disable subscription
        await api.updateSubscription(state.subscription.id, { enabled: false });
        this.store.setState({
          subscription: { ...state.subscription, enabled: false },
        });
        this.notificationBanner.show("Notifications disabled", "success");
      }
    } catch (err) {
      console.error("Toggle notifications error:", err);
      this.notificationBanner.show("Failed to update notifications", "error");
      // Revert toggle
      const toggle = document.getElementById("toggle-notifications") as HTMLInputElement;
      if (toggle) toggle.checked = !enabled;
    }
  }
}

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
