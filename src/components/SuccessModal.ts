import { store } from "../lib/store";

export function SuccessModal(): string {
  if (!store.showSuccessModal) {
    return "";
  }

  return `
    <div class="modal-overlay" id="success-modal">
      <div class="modal">
        <div class="modal__header">
          <div class="modal__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <h2 class="modal__title">Schedule Saved!</h2>
          <p class="modal__text">
            Your collection schedule has been saved successfully. Thank you for helping keep the community informed!
          </p>
        </div>
        <div class="modal__body">
          <div class="notification-settings">
            <div class="notification-settings__header">
              <div class="notification-settings__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
              </div>
              <div>
                <div class="notification-settings__title">Get Reminders</div>
                <div class="notification-settings__status">Never miss bin day again</div>
              </div>
            </div>
            <p class="form-hint" style="margin-bottom: var(--space-4);">
              Would you like to receive push notifications the night before collection day?
            </p>
            <div class="form-section">
              <label class="form-label" for="reminder-time">Reminder Time</label>
              <select class="form-select" id="reminder-time">
                <option value="18:00">6:00 PM - Evening before</option>
                <option value="19:00">7:00 PM - Evening before</option>
                <option value="20:00" selected>8:00 PM - Evening before</option>
                <option value="21:00">9:00 PM - Evening before</option>
                <option value="06:00">6:00 AM - Morning of</option>
                <option value="07:00">7:00 AM - Morning of</option>
              </select>
            </div>
          </div>
          <div class="modal__actions">
            <button class="btn btn--accent btn--large btn--full" id="enable-notifications-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              Enable Notifications
            </button>
            <button class="btn btn--ghost btn--full" id="skip-notifications-btn">
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function setupSuccessModalListeners(): void {
  const enableBtn = document.getElementById("enable-notifications-btn");
  const skipBtn = document.getElementById("skip-notifications-btn");
  const overlay = document.getElementById("success-modal");
  const reminderTimeSelect = document.getElementById("reminder-time") as HTMLSelectElement | null;

  if (enableBtn) {
    enableBtn.addEventListener("click", async () => {
      const reminderTime = reminderTimeSelect?.value || "20:00";

      // Check if push notifications are supported
      if ("Notification" in window) {
        try {
          const permission = await Notification.requestPermission();

          if (permission === "granted") {
            // Save the subscription
            if (store.prefillData) {
              store.addActiveSubscription({
                streetCollectionId:
                  store.prefillData.streetCollectionId || store.prefillData.id || "",
                streetName: store.prefillData.streetName || "",
                suburb: store.prefillData.suburb || "",
                streetNumber: store.prefillData.streetNumber || "",
                collectionDay: store.prefillData.collectionDay || "monday",
                reminderTime: reminderTime,
                enabled: true,
              });
            }

            // Close modal and show success toast
            store.showSuccessModal = false;
            store.prefillData = null;

            // Trigger re-render
            window.dispatchEvent(new CustomEvent("app:rerender"));

            // Show success notification
            showToast(
              "Notifications enabled! You'll be reminded before each collection.",
              "success"
            );
          } else {
            showToast(
              "Notifications were blocked. You can enable them in your browser settings.",
              "error"
            );
          }
        } catch (error) {
          console.error("Error requesting notification permission:", error);
          showToast("Unable to enable notifications. Please try again.", "error");
        }
      } else {
        showToast("Push notifications are not supported in your browser.", "error");
      }
    });
  }

  if (skipBtn) {
    skipBtn.addEventListener("click", () => {
      store.showSuccessModal = false;
      store.prefillData = null;
      window.dispatchEvent(new CustomEvent("app:rerender"));
    });
  }

  // Close on overlay click
  if (overlay) {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        store.showSuccessModal = false;
        store.prefillData = null;
        window.dispatchEvent(new CustomEvent("app:rerender"));
      }
    });
  }
}

function showToast(message: string, type: "success" | "error" = "success"): void {
  // Remove existing toast if any
  const existingToast = document.querySelector(".notification-banner");
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement("div");
  toast.className = `notification-banner notification-banner--${type}`;
  toast.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px;">
      ${
        type === "success"
          ? '<polyline points="20 6 9 17 4 12"></polyline>'
          : '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>'
      }
    </svg>
    <span>${message}</span>
  `;

  document.body.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add("notification-banner--visible");
  });

  // Auto-remove after 5 seconds
  setTimeout(() => {
    toast.classList.remove("notification-banner--visible");
    setTimeout(() => toast.remove(), 300);
  }, 5000);
}
