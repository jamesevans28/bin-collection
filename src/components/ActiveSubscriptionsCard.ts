import { store } from "../lib/store";
import { navigateTo } from "../lib/router";

export function ActiveSubscriptionsCard(): string {
  const subscriptions = store.activeSubscriptions;

  if (subscriptions.length === 0) {
    return "";
  }

  // Get the first (primary) subscription to display
  const primary = subscriptions[0];
  const additionalCount = subscriptions.length - 1;

  return `
    <div class="active-subscriptions">
      <div class="active-subscriptions__card" id="active-subscriptions-card" role="button" tabindex="0" aria-label="Manage notification settings for ${
        primary.streetName
      }">
        <div class="active-subscriptions__header">
          <svg class="active-subscriptions__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <span class="active-subscriptions__label">Notifications Active</span>
        </div>
        <div class="active-subscriptions__street">
          ${primary.streetNumber ? `${primary.streetNumber} ` : ""}${primary.streetName}
        </div>
        <div class="active-subscriptions__details">
          <span>${primary.suburb}</span>
          <span>•</span>
          <span>${capitalizeFirst(primary.collectionDay)}s at ${formatTime(
    primary.reminderTime
  )}</span>
        </div>
        ${
          additionalCount > 0
            ? `
          <div class="active-subscriptions__details" style="margin-top: var(--space-1);">
            <span>+ ${additionalCount} other address${additionalCount > 1 ? "es" : ""}</span>
          </div>
        `
            : ""
        }
        <div class="active-subscriptions__cta">
          <span>Manage notifications</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </div>
      </div>
    </div>
  `;
}

export function setupActiveSubscriptionsListeners(): void {
  const card = document.getElementById("active-subscriptions-card");

  if (card) {
    const handleClick = () => {
      navigateTo("/notifications");
    };

    card.addEventListener("click", handleClick);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleClick();
      }
    });
  }
}

function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}
