import { store, ActiveSubscription } from "../lib/store";
import { navigateTo } from "../lib/router";
import { AdPlaceholder } from "../components/AdPlaceholder";

export function NotificationManagementPage(): string {
  const subscriptions = store.activeSubscriptions;

  return `
    <main class="page-section">
      <div class="container">
        <div class="page-header">
          <h1 class="page-title">Notification Settings</h1>
          <p class="page-subtitle">Manage your bin collection reminders</p>
        </div>

        ${subscriptions.length === 0 ? renderEmptyState() : renderSubscriptionsList(subscriptions)}

        ${AdPlaceholder("leaderboard")}
      </div>
    </main>
  `;
}

function renderEmptyState(): string {
  return `
    <div class="search-card" style="max-width: var(--content-width); margin: 0 auto;">
      <div class="search-card__body" style="text-align: center; padding: var(--space-10);">
        <div style="width: 64px; height: 64px; margin: 0 auto var(--space-4); display: flex; align-items: center; justify-content: center; background: var(--color-surface); border-radius: var(--radius-full);">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 32px; height: 32px; color: var(--color-text-muted);">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
          </svg>
        </div>
        <h2 style="font-size: var(--text-xl); font-weight: 700; margin-bottom: var(--space-2);">No Active Reminders</h2>
        <p style="color: var(--color-text-secondary); margin-bottom: var(--space-6);">
          You haven't set up any bin collection reminders yet. Search for your address to get started.
        </p>
        <a href="/" class="btn btn--primary btn--large" id="go-home-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          Find My Address
        </a>
      </div>
    </div>
  `;
}

function renderSubscriptionsList(subscriptions: ActiveSubscription[]): string {
  return `
    <div class="search-card" style="max-width: var(--content-width); margin: 0 auto;">
      <div class="search-card__body">
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          ${subscriptions.map((sub, index) => renderSubscriptionCard(sub, index)).join("")}
        </div>

        <div style="margin-top: var(--space-6); padding-top: var(--space-6); border-top: 1px solid var(--color-border-light);">
          <button class="btn btn--secondary btn--full" id="add-another-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Add Another Address
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderSubscriptionCard(sub: ActiveSubscription, index: number): string {
  return `
    <div class="notification-item" data-index="${index}" style="padding: var(--space-4); background: var(--color-surface); border-radius: var(--radius-xl);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-4);">
        <div style="flex: 1;">
          <div style="font-weight: 600; color: var(--color-text); margin-bottom: var(--space-1);">
            ${sub.streetNumber ? `${sub.streetNumber} ` : ""}${sub.streetName}
          </div>
          <div style="font-size: var(--text-sm); color: var(--color-text-secondary);">
            ${sub.suburb}
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: var(--space-2);">
          <span class="badge ${sub.enabled ? "badge--success" : "badge--warning"}">
            ${sub.enabled ? "Active" : "Paused"}
          </span>
        </div>
      </div>
      
      <div style="margin-top: var(--space-4); display: grid; gap: var(--space-4);">
        <div class="form-row form-row--2">
          <div>
            <label class="form-label" style="font-size: var(--text-xs);">Collection Day</label>
            <div style="font-weight: 500; color: var(--color-text);">${capitalizeFirst(
              sub.collectionDay
            )}s</div>
          </div>
          <div>
            <label class="form-label" style="font-size: var(--text-xs);">Reminder Time</label>
            <select class="form-select" data-subscription-index="${index}" data-field="reminderTime" style="padding: var(--space-2) var(--space-3);">
              <option value="18:00" ${
                sub.reminderTime === "18:00" ? "selected" : ""
              }>6:00 PM</option>
              <option value="19:00" ${
                sub.reminderTime === "19:00" ? "selected" : ""
              }>7:00 PM</option>
              <option value="20:00" ${
                sub.reminderTime === "20:00" ? "selected" : ""
              }>8:00 PM</option>
              <option value="21:00" ${
                sub.reminderTime === "21:00" ? "selected" : ""
              }>9:00 PM</option>
              <option value="06:00" ${
                sub.reminderTime === "06:00" ? "selected" : ""
              }>6:00 AM (day of)</option>
              <option value="07:00" ${
                sub.reminderTime === "07:00" ? "selected" : ""
              }>7:00 AM (day of)</option>
            </select>
          </div>
        </div>
      </div>

      <div style="margin-top: var(--space-4); display: flex; gap: var(--space-2); flex-wrap: wrap;">
        <button class="btn btn--small ${
          sub.enabled ? "btn--secondary" : "btn--primary"
        }" data-toggle-index="${index}">
          ${sub.enabled ? "Pause Reminders" : "Enable Reminders"}
        </button>
        <button class="btn btn--small btn--ghost" style="color: var(--color-error);" data-remove-index="${index}">
          Remove
        </button>
      </div>
    </div>
  `;
}

export function setupNotificationManagementListeners(): void {
  // Go home button
  const goHomeBtn = document.getElementById("go-home-btn");
  if (goHomeBtn) {
    goHomeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo("/");
    });
  }

  // Add another button
  const addAnotherBtn = document.getElementById("add-another-btn");
  if (addAnotherBtn) {
    addAnotherBtn.addEventListener("click", () => {
      navigateTo("/");
    });
  }

  // Reminder time changes
  document
    .querySelectorAll('[data-subscription-index][data-field="reminderTime"]')
    .forEach((select) => {
      select.addEventListener("change", (e) => {
        const target = e.target as HTMLSelectElement;
        const index = parseInt(target.dataset.subscriptionIndex || "0", 10);
        const value = target.value;

        if (store.activeSubscriptions[index]) {
          store.activeSubscriptions[index].reminderTime = value;
          store.saveActiveSubscriptions();
        }
      });
    });

  // Toggle buttons
  document.querySelectorAll("[data-toggle-index]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const target = e.target as HTMLButtonElement;
      const index = parseInt(target.dataset.toggleIndex || "0", 10);

      if (store.activeSubscriptions[index]) {
        store.activeSubscriptions[index].enabled = !store.activeSubscriptions[index].enabled;
        store.saveActiveSubscriptions();
        window.dispatchEvent(new CustomEvent("app:rerender"));
      }
    });
  });

  // Remove buttons
  document.querySelectorAll("[data-remove-index]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const target = e.target as HTMLButtonElement;
      const index = parseInt(target.dataset.removeIndex || "0", 10);

      if (confirm("Remove this address from your reminders?")) {
        store.activeSubscriptions.splice(index, 1);
        store.saveActiveSubscriptions();
        window.dispatchEvent(new CustomEvent("app:rerender"));
      }
    });
  });
}

function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
