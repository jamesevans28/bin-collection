import type { StreetCollectionData, CollectionEvent, BinType } from "../../shared/types.js";
import { BIN_INFO, REMINDER_TIME_LABELS, ReminderTime } from "../../shared/types.js";
import { icons } from "../lib/icons.js";
import { format, parseISO, formatDistanceToNow } from "date-fns";

interface CollectionCardProps {
  streetNumber: string;
  streetCollection: StreetCollectionData;
  collections: CollectionEvent[];
  nextCollection: CollectionEvent | null;
  subscription: { id: string; reminderTime: string; enabled: boolean } | null;
}

export function CollectionCard({
  streetNumber,
  streetCollection,
  collections,
  nextCollection,
  subscription,
}: CollectionCardProps): string {
  const fullAddress = streetNumber
    ? `${streetNumber} ${streetCollection.streetName}, ${streetCollection.suburb} ${streetCollection.postcode}`
    : `${streetCollection.streetName}, ${streetCollection.suburb}`;

  return `
    <div class="collection-card">
      <div class="collection-card__header">
        <button id="back-button" class="btn btn--icon btn--ghost">
          ${icons.arrowLeft}
          <span>Back to search</span>
        </button>
        <div class="collection-card__address">${escapeHtml(fullAddress)}</div>
        <h2 class="collection-card__title">
          Collection every ${capitalizeFirst(streetCollection.collectionDay)}
        </h2>
        ${
          streetCollection.verificationCount > 1
            ? `<div class="collection-card__verified">${icons.checkCircle} Verified by ${streetCollection.verificationCount} residents</div>`
            : ""
        }
      </div>
      
      <div class="collection-card__body">
        ${nextCollection ? renderNextCollection(nextCollection) : renderNoCollection()}
        
        ${renderActions(streetCollection.id, streetNumber, subscription)}
        
        ${renderCalendarPreview(collections)}
        
        ${renderShareSection()}
      </div>
    </div>
  `;
}

function renderNextCollection(collection: CollectionEvent): string {
  const date = parseISO(collection.date);
  const formattedDate = format(date, "EEEE, d MMMM");

  let relativeText = "";
  if (collection.isToday) {
    relativeText = "Today! Don't forget to put your bins out";
  } else if (collection.isTomorrow) {
    relativeText = "Tomorrow – put your bins out tonight";
  } else {
    relativeText = formatDistanceToNow(date, { addSuffix: true });
  }

  return `
    <div class="collection-card__next">
      <div class="collection-card__next-label">Next Collection</div>
      <div class="collection-card__next-date">${formattedDate}</div>
      <div class="collection-card__next-relative">${relativeText}</div>
    </div>
    
    <div class="collection-card__bins">
      ${collection.bins.map((bin) => renderBinBadge(bin)).join("")}
    </div>
  `;
}

function renderNoCollection(): string {
  return `
    <div class="empty-state">
      <div class="empty-state__icon">${icons.calendar}</div>
      <div class="empty-state__title">No upcoming collections</div>
      <div class="empty-state__description">Check back later for your collection schedule.</div>
    </div>
  `;
}

function getBinIcon(bin: BinType): string {
  switch (bin) {
    case "garbage":
      return icons.trash;
    case "recycling":
      return icons.recycle;
    case "green-waste":
      return icons.leaf;

    default:
      return icons.trash;
  }
}

function renderBinBadge(bin: BinType): string {
  const info = BIN_INFO[bin];
  return `
    <div class="bin-badge bin-badge--${bin}">
      <span class="bin-badge__icon" style="color: ${info.color}">${getBinIcon(bin)}</span>
      <span>${info.name}</span>
    </div>
  `;
}

function renderActions(
  streetCollectionId: string,
  streetNumber: string,
  subscription: { id: string; reminderTime: string; enabled: boolean } | null
): string {
  const hasNotifications = subscription && subscription.enabled;
  // Map string time to ReminderTime label or use as-is
  const reminderLabel = subscription?.reminderTime
    ? REMINDER_TIME_LABELS[subscription.reminderTime as ReminderTime] || subscription.reminderTime
    : "";

  return `
    <div class="collection-card__actions">
      <button 
        id="enable-notifications" 
        class="btn ${hasNotifications ? "btn--secondary" : "btn--primary"}"
        data-collection-id="${streetCollectionId}"
        data-street-number="${escapeHtml(streetNumber)}"
        ${hasNotifications ? "disabled" : ""}
      >
        ${hasNotifications ? icons.bellOff : icons.bell}
        ${hasNotifications ? `Reminders On (${reminderLabel})` : "Enable Reminders"}
      </button>
      
      <button id="download-calendar" class="btn btn--secondary" 
              data-collection-id="${streetCollectionId}"
              data-street-number="${escapeHtml(streetNumber)}">
        ${icons.download}
        Download Calendar (.ics)
      </button>
    </div>
  `;
}

function renderCalendarPreview(collections: CollectionEvent[]): string {
  if (collections.length === 0) {
    return "";
  }

  // Show next 6 collections
  const upcomingCollections = collections.slice(0, 6);

  return `
    <div class="calendar-preview">
      <h3 class="calendar-preview__title">
        ${icons.calendar}
        Upcoming Collections
      </h3>
      <div class="calendar-list">
        ${upcomingCollections
          .map((collection) => {
            const date = parseISO(collection.date);
            const formattedDate = format(date, "d MMM");
            const dayName = format(date, "EEEE");

            let className = "calendar-item";
            if (collection.isToday) className += " calendar-item--today";
            else if (collection.isTomorrow) className += " calendar-item--tomorrow";

            return `
            <div class="${className}">
              <div>
                <div class="calendar-item__date">${formattedDate}</div>
                <div class="calendar-item__day">${dayName}</div>
              </div>
              <div class="calendar-item__bins">
                ${collection.bins
                  .map(
                    (bin) => `
                  <span class="calendar-item__bin-icon" title="${
                    BIN_INFO[bin].name
                  }" style="color: ${BIN_INFO[bin].color}">${getBinIcon(bin)}</span>
                `
                  )
                  .join("")}
              </div>
            </div>
          `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderShareSection(): string {
  return `
    <div class="share-section">
      <h4 class="share-section__title">Share with family & neighbors</h4>
      <div class="share-buttons">
        <a 
          id="share-whatsapp"
          href="#" 
          target="_blank"
          rel="noopener noreferrer"
          class="share-btn share-btn--whatsapp"
        >
          ${icons.messageCircle}
          WhatsApp
        </a>
        <button id="share-copy" class="share-btn share-btn--copy">
          ${icons.copy}
          Copy Link
        </button>
        <button id="share-native" class="share-btn" style="display: none;">
          ${icons.share}
          Share
        </button>
      </div>
    </div>
  `;
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
