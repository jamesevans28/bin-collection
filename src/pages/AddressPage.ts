import type {
  GeocodedAddress,
  StreetCollectionData,
  CollectionEvent,
  AddressInferenceDetails,
  CollectionDay,
  BinType,
} from "../../shared/types.js";
import { BIN_INFO, DAY_NAMES } from "../../shared/types.js";
import { icons } from "../lib/icons.js";
import { AdPlaceholder } from "../components/AdPlaceholder.js";

interface AddressPageProps {
  address: GeocodedAddress;
  streetCollection: StreetCollectionData | null;
  collections: CollectionEvent[];
  nextCollection: CollectionEvent | null;
  subscription: { id: string; reminderTime: string; enabled: boolean } | null;
  inferenceContext: AddressInferenceDetails | null;
  needsConfirmation: boolean;
  loading: boolean;
  error: string | null;
}

export function AddressPage({
  address,
  streetCollection,
  collections,
  nextCollection,
  subscription,
  inferenceContext,
  needsConfirmation,
  loading,
  error,
}: AddressPageProps): string {
  const hasSchedule = !!streetCollection;
  const isVerified = hasSchedule && streetCollection.isVerified;
  const needsSchedule = !hasSchedule || needsConfirmation;

  return `
    <div class="address-page">
      <div class="container">
        <button id="back-to-search" class="btn btn--ghost back-button">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          <span>Back to search</span>
        </button>

        <div class="address-header">
          <div class="address-header__content">
            <h1 class="address-header__title">${escapeHtml(address.fullAddress)}</h1>
            <p class="address-header__meta">${escapeHtml(address.suburb)}, ${escapeHtml(
    address.state
  )} ${escapeHtml(address.postcode)}</p>
          </div>
          ${renderStatusBadge(hasSchedule, isVerified, needsConfirmation)}
        </div>

        ${error ? `<div class="alert alert--error">${escapeHtml(error)}</div>` : ""}
        
        ${inferenceContext ? renderInferenceAlert(inferenceContext) : ""}

        <div class="address-content">
          ${
            hasSchedule && !needsSchedule
              ? renderScheduleView(
                  address,
                  streetCollection,
                  collections,
                  nextCollection,
                  subscription,
                  loading
                )
              : renderScheduleForm(address, streetCollection, needsConfirmation, loading)
          }
        </div>
      </div>
    </div>
  `;
}

function renderStatusBadge(
  hasSchedule: boolean,
  isVerified: boolean,
  needsConfirmation: boolean
): string {
  if (!hasSchedule) {
    return `
      <span class="status-badge status-badge--none">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
        No schedule
      </span>
    `;
  }

  if (needsConfirmation || !isVerified) {
    return `
      <span class="status-badge status-badge--unverified">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
          <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>
        Needs confirmation
      </span>
    `;
  }

  return `
    <span class="status-badge status-badge--verified">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      Verified schedule
    </span>
  `;
}

function renderInferenceAlert(inference: AddressInferenceDetails): string {
  const alertType = inference.type === "auto-confirmed" ? "alert--success" : "alert--info";
  return `
    <div class="alert ${alertType}">
      <div class="alert__icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
      </div>
      <div class="alert__content">
        <p>${escapeHtml(inference.message)}</p>
        ${
          inference.supportingAddresses.length > 0
            ? `
          <p class="alert__detail">Based on neighbors: ${escapeHtml(
            inference.supportingAddresses.join(", ")
          )}</p>
        `
            : ""
        }
      </div>
    </div>
  `;
}

function renderScheduleView(
  _address: GeocodedAddress,
  streetCollection: StreetCollectionData,
  collections: CollectionEvent[],
  nextCollection: CollectionEvent | null,
  subscription: { id: string; reminderTime: string; enabled: boolean } | null,
  loading: boolean
): string {
  const upcomingCollections = collections.slice(0, 4);

  return `
    <div class="schedule-view">
      ${nextCollection ? renderNextCollection(nextCollection) : ""}
      
      <div class="schedule-grid">
        <div class="schedule-card">
          <h2 class="schedule-card__title">Collection Schedule</h2>
          <div class="schedule-details">
            <div class="schedule-detail">
              <span class="schedule-detail__label">Collection Day</span>
              <span class="schedule-detail__value">${capitalizeFirst(
                streetCollection.collectionDay
              )}</span>
            </div>
            <div class="schedule-detail">
              <span class="schedule-detail__label">Cycle Week 1 Bins</span>
              <div class="bin-list">
                ${streetCollection.week1Bins.map((bin) => renderBinBadge(bin)).join("")}
              </div>
            </div>
            <div class="schedule-detail">
              <span class="schedule-detail__label">Cycle Week 2 Bins</span>
              <div class="bin-list">
                ${streetCollection.week2Bins.map((bin) => renderBinBadge(bin)).join("")}
              </div>
            </div>
            ${
              streetCollection.week3Bins && streetCollection.week3Bins.length > 0
                ? `
              <div class="schedule-detail">
                <span class="schedule-detail__label">Cycle Week 3 Bins</span>
                <div class="bin-list">
                  ${streetCollection.week3Bins.map((bin) => renderBinBadge(bin)).join("")}
                </div>
              </div>
            `
                : ""
            }
            ${
              streetCollection.week4Bins && streetCollection.week4Bins.length > 0
                ? `
              <div class="schedule-detail">
                <span class="schedule-detail__label">Cycle Week 4 Bins</span>
                <div class="bin-list">
                  ${streetCollection.week4Bins.map((bin) => renderBinBadge(bin)).join("")}
                </div>
              </div>
            `
                : ""
            }
          </div>
          </div>
          
          <div class="schedule-actions">
            <button type="button" id="report-incorrect" class="btn btn--ghost btn--small">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              Report incorrect
            </button>
          </div>
        </div>

        <div class="schedule-card">
          <h2 class="schedule-card__title">Upcoming Collections</h2>
          ${
            loading && upcomingCollections.length === 0
              ? `<div class="schedule-loading"><div class="spinner"></div></div>`
              : ""
          }
          ${
            upcomingCollections.length > 0
              ? `
            <div class="upcoming-list">
              ${upcomingCollections.map((col) => renderUpcomingCollection(col)).join("")}
            </div>
          `
              : ""
          }
          ${
            !loading && upcomingCollections.length === 0
              ? `
            <p class="schedule-empty">No upcoming collections scheduled.</p>
          `
              : ""
          }
        </div>
      </div>

      <div class="schedule-card schedule-card--actions">
        <h2 class="schedule-card__title">Reminders & Sharing</h2>
        
        <div class="action-grid">
          ${renderNotificationSection(subscription, streetCollection.id)}
          ${renderSharingSection()}
        </div>
      </div>
    </div>

    ${AdPlaceholder("leaderboard")}
  `;
}

function renderNextCollection(collection: CollectionEvent): string {
  const dateObj = new Date(collection.date);
  const dateStr = dateObj.toLocaleDateString("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return `
    <div class="next-collection">
      <div class="next-collection__content">
        <span class="next-collection__label">Next Collection</span>
        <h2 class="next-collection__date">${dateStr}</h2>
        <div class="next-collection__bins">
          ${collection.bins.map((bin) => renderBinBadge(bin)).join("")}
        </div>
      </div>
      ${
        collection.isToday || collection.isTomorrow
          ? `
        <span class="next-collection__badge">
          ${collection.isToday ? "Today" : "Tomorrow"}
        </span>
      `
          : ""
      }
    </div>
  `;
}

function renderUpcomingCollection(collection: CollectionEvent): string {
  const dateObj = new Date(collection.date);
  const dateStr = dateObj.toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return `
    <div class="upcoming-item">
      <div class="upcoming-item__date">
        <span class="upcoming-item__day">${dateStr}</span>
      </div>
      <div class="upcoming-item__bins">
        ${collection.bins
          .map(
            (bin) => `
          <span class="bin-mini" style="background: ${BIN_INFO[bin].color};" title="${BIN_INFO[bin].name}"></span>
        `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderBinBadge(bin: string): string {
  const info = BIN_INFO[bin as keyof typeof BIN_INFO];
  return `
    <span class="bin-badge" style="--bin-color: ${info.color};">
      <span class="bin-badge__icon">${getBinIcon(bin)}</span>
      <span class="bin-badge__name">${info.name.split(" ")[0]}</span>
    </span>
  `;
}

function getBinIcon(bin: string): string {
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

function renderNotificationSection(
  subscription: { id: string; reminderTime: string; enabled: boolean } | null,
  collectionId: string
): string {
  const hasSubscription = !!subscription;

  return `
    <div class="action-section">
      <div class="action-section__header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
        </svg>
        <div>
          <h3 class="action-section__title">Notifications</h3>
          <p class="action-section__description">Get reminders before collection day</p>
        </div>
      </div>
      ${
        hasSubscription
          ? `
        <div class="notification-controls">
          <label class="toggle-switch">
            <input type="checkbox" id="toggle-notifications" ${
              subscription.enabled ? "checked" : ""
            } />
            <span class="toggle-switch__slider"></span>
          </label>
          <span class="notification-status">${subscription.enabled ? "On" : "Off"}</span>
        </div>
      `
          : `
        <button type="button" id="enable-notifications" data-collection-id="${collectionId}" class="btn btn--primary btn--small">
          Enable Notifications
        </button>
      `
      }
    </div>
  `;
}

function renderSharingSection(): string {
  return `
    <div class="action-section">
      <div class="action-section__header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="18" cy="5" r="3"></circle>
          <circle cx="6" cy="12" r="3"></circle>
          <circle cx="18" cy="19" r="3"></circle>
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
        </svg>
        <div>
          <h3 class="action-section__title">Share Schedule</h3>
          <p class="action-section__description">Help your neighbors find their schedule</p>
        </div>
      </div>
      <div class="share-buttons">
        <button type="button" id="share-native" class="btn btn--secondary btn--small" style="display: none;">
          Share
        </button>
        <button type="button" id="share-copy" class="btn btn--secondary btn--small">
          Copy Link
        </button>
      </div>
    </div>
  `;
}

function renderScheduleForm(
  address: GeocodedAddress,
  streetCollection: StreetCollectionData | null,
  needsConfirmation: boolean,
  loading: boolean
): string {
  const title = needsConfirmation ? "Confirm Collection Schedule" : "Add Collection Schedule";
  const subtitle = needsConfirmation
    ? "Please confirm or update the collection details below"
    : "Share your bin collection schedule to help your neighbors";

  return `
    <div class="schedule-form-section">
      <div class="schedule-form-header">
        <h2 class="schedule-form-title">${title}</h2>
        <p class="schedule-form-subtitle">${subtitle}</p>
      </div>

      ${
        needsConfirmation && streetCollection
          ? renderSuggestedSchedulePreview(streetCollection)
          : ""
      }

      <form id="address-schedule-form" class="schedule-form">
        <input type="hidden" name="streetNumber" value="${escapeHtml(address.streetNumber)}" />
        <input type="hidden" name="streetName" value="${escapeHtml(address.streetName)}" />
        <input type="hidden" name="suburb" value="${escapeHtml(address.suburb)}" />
        <input type="hidden" name="postcode" value="${escapeHtml(address.postcode)}" />
        <input type="hidden" name="state" value="${escapeHtml(address.state)}" />
        ${
          streetCollection?.id
            ? `<input type="hidden" name="existingId" value="${escapeHtml(streetCollection.id)}" />`
            : ""
        }

        ${renderScheduleFormFields(streetCollection)}

        <div class="form-actions">
          <button type="submit" class="btn btn--primary btn--large" ${loading ? "disabled" : ""}>
            ${loading ? "Saving..." : needsConfirmation ? "Confirm Schedule" : "Save Schedule"}
          </button>
        </div>
      </form>
    </div>
  `;
}

function renderSuggestedSchedulePreview(streetCollection: StreetCollectionData): string {
  return `
    <div class="suggested-schedule">
      <div class="suggested-schedule__header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>Suggested schedule from nearby addresses</span>
      </div>
      <div class="suggested-schedule__content">
        <span><strong>${capitalizeFirst(streetCollection.collectionDay)}:</strong></span>
        ${streetCollection.week1Bins.map((b) => BIN_INFO[b].name).join(", ")} (Week 1)
      </div>
    </div>
  `;
}

function renderScheduleFormFields(prefillData: StreetCollectionData | null): string {
  const collectionDays: CollectionDay[] = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const binTypes: BinType[] = ["garbage", "recycling", "green-waste"];
  const selectedDay = prefillData?.collectionDay || "";

  const getWeekBins = (week: number): string[] => {
    if (!prefillData) return [];
    switch (week) {
      case 1:
        return prefillData.week1Bins || [];
      case 2:
        return prefillData.week2Bins || [];
      case 3:
        return prefillData.week3Bins || [];
      case 4:
        return prefillData.week4Bins || [];
      default:
        return [];
    }
  };

  return `
    <div class="form-section">
      <label class="form-label">Collection Day</label>
      <div class="day-selector">
        ${collectionDays
          .map(
            (day) => `
          <label class="day-option">
            <input type="radio" name="collectionDay" value="${day}" class="day-option__input" required ${
              selectedDay === day ? "checked" : ""
            } />
            <span class="day-option__label">${DAY_NAMES[day as CollectionDay].slice(0, 3)}</span>
          </label>
        `
          )
          .join("")}
      </div>
    </div>

    <div class="form-section">
      <label class="form-label">Bins Collected (4-week rotation)</label>
      <p class="form-hint">Select which bins are collected each week of the cycle. Week 1 is the next collection, Week 2 is one week later, etc.</p>
      
      ${[1, 2, 3, 4]
        .map(
          (week) => `
        <div class="week-selector ${week > 2 ? "week-selector--optional" : ""}">
          <div class="week-selector__header">
            <span class="week-selector__label">Cycle Week ${week}</span>
            ${
              week > 2
                ? '<span class="week-selector__hint">(optional - if your schedule repeats every 4 weeks)</span>'
                : ""
            }
          </div>
          <div class="bin-selector">
            ${binTypes
              .map((bin) => {
                const info = BIN_INFO[bin as BinType];
                const weekBins = getWeekBins(week);
                return `
                <label class="bin-option bin-option--${bin}">
                  <input type="checkbox" name="week${week}Bins" value="${bin}" class="bin-option__input" ${
                  weekBins.includes(bin) ? "checked" : ""
                } />
                  <span class="bin-option__box">
                    <span class="bin-option__icon" style="color: ${info.color}">
                      ${getBinIcon(bin)}
                    </span>
                    <span class="bin-option__name">${info.name.split(" ")[0]}</span>
                  </span>
                </label>
              `;
              })
              .join("")}
          </div>
        </div>
      `
        )
        .join("")}
    </div>
  `;
}

function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
