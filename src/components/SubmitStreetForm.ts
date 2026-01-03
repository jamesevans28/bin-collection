import type {
  GeocodedAddress,
  CollectionDay,
  BinType,
  StreetCollectionData,
  AddressInferenceDetails,
} from "../../shared/types.js";
import { DAY_NAMES, BIN_INFO } from "../../shared/types.js";
import { icons } from "../lib/icons.js";

interface SubmitStreetFormProps {
  address: GeocodedAddress;
  loading: boolean;
  error: string | null;
  isVerificationMode?: boolean;
  prefillData?: Partial<StreetCollectionData> | null;
  inferenceContext?: AddressInferenceDetails | null;
}

export function SubmitStreetForm({
  address,
  loading,
  error,
  isVerificationMode = false,
  prefillData,
  inferenceContext,
}: SubmitStreetFormProps): string {
  const collectionDays: CollectionDay[] = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  const binTypes: BinType[] = ["garbage", "recycling", "green-waste"];

  // Prefill values from existing data
  const selectedDay = prefillData?.collectionDay || "";
  const week1Bins = prefillData?.week1Bins || [];
  const week2Bins = prefillData?.week2Bins || [];
  const week3Bins = prefillData?.week3Bins || [];
  const week4Bins = prefillData?.week4Bins || [];

  const getWeekBins = (week: number): BinType[] => {
    switch (week) {
      case 1:
        return week1Bins;
      case 2:
        return week2Bins;
      case 3:
        return week3Bins;
      case 4:
        return week4Bins;
      default:
        return [];
    }
  };

  // Calculate next occurrence of each collection day
  const getNextDate = (dayName: CollectionDay): string => {
    const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const targetDay = days.indexOf(dayName);
    const today = new Date();
    const currentDay = today.getDay();

    let daysUntil = targetDay - currentDay;
    if (daysUntil <= 0) daysUntil += 7; // Get next occurrence

    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + daysUntil);

    const day = nextDate.getDate();
    const suffix = (day: number): string => {
      if (day > 3 && day < 21) return "th";
      switch (day % 10) {
        case 1:
          return "st";
        case 2:
          return "nd";
        case 3:
          return "rd";
        default:
          return "th";
      }
    };

    const month = nextDate.toLocaleDateString("en-AU", { month: "long" });
    return `${day}${suffix(day)} ${month}`;
  };

  const title = isVerificationMode ? "Verify Collection Schedule" : "Add Collection Schedule";
  const subtitle = isVerificationMode
    ? "This schedule hasn't been verified yet. Please confirm the details are correct to help your community."
    : "Help your neighbors by sharing your bin collection details";
  const inferenceAlert = inferenceContext
    ? `<div class="alert ${
        inferenceContext.type === "auto-confirmed" ? "alert--success" : "alert--info"
      }" style="margin-bottom: var(--space-4);">
        ${escapeHtml(inferenceContext.message)}
      </div>`
    : "";

  return `
    <section class="submit-section">
      <div class="container">
        <div class="submit-card">
          <button id="back-to-search" class="btn btn--ghost back-button" style="margin-bottom: var(--space-4);">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Back to search</span>
          </button>
          
          <div class="submit-card__header">
            <h2 class="submit-card__title">
              ${
                isVerificationMode
                  ? `
                <span style="display: inline-flex; align-items: center; gap: var(--space-2);">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 24px; height: 24px; color: var(--color-accent);">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                  ${title}
                </span>
              `
                  : title
              }
            </h2>
            <p class="submit-card__subtitle">${subtitle}</p>
          </div>
          
          <div class="submit-card__body">
            <div class="submit-card__address">
              <div class="submit-card__address-label">Address</div>
              <div class="submit-card__address-text">${escapeHtml(address.fullAddress)}</div>
            </div>
            
            ${
              isVerificationMode
                ? `
              <div class="alert alert--info" style="margin-bottom: var(--space-4);">
                <strong>Current data from community:</strong> The schedule below was submitted by another resident. 
                Please verify if this matches your collection schedule.
              </div>
            `
                : ""
            }
            ${inferenceAlert}
            
            ${error ? `<div class="alert alert--error">${escapeHtml(error)}</div>` : ""}
            
            <form id="submit-street-form" class="submit-form">
              <input type="hidden" name="streetNumber" value="${escapeHtml(
                address.streetNumber || ""
              )}" />
              <input type="hidden" name="streetName" value="${escapeHtml(address.streetName)}" />
              <input type="hidden" name="suburb" value="${escapeHtml(address.suburb)}" />
              <input type="hidden" name="postcode" value="${escapeHtml(address.postcode)}" />
              <input type="hidden" name="state" value="${escapeHtml(address.state)}" />
              ${
                isVerificationMode && prefillData?.id
                  ? `<input type="hidden" name="existingId" value="${escapeHtml(
                      prefillData.id
                    )}" />`
                  : ""
              }
              
              <div class="form-section">
                <label class="form-label">What day are your bins collected?</label>
                <div class="day-selector">
                  ${collectionDays
                    .map(
                      (day) => `
                    <label class="day-option">
                      <input type="radio" name="collectionDay" value="${day}" class="day-option__input" required data-day="${day}" data-date="${getNextDate(
                        day
                      )}" ${selectedDay === day ? "checked" : ""} />
                      <span class="day-option__label">${DAY_NAMES[day].slice(0, 3)}</span>
                    </label>
                  `
                    )
                    .join("")}
                </div>
              </div>
              
              <div class="form-section">
                <label class="form-label">Which bins are collected each week?</label>
                <p class="form-hint">
                  Select the bins for each of the next 4 weeks. Most councils alternate between 2 patterns.
                </p>
                
                ${[1, 2, 3, 4]
                  .map(
                    (week) => `
                  <div class="week-selector ${week > 2 ? "week-selector--optional" : ""}">
                    <div class="week-selector__header">
                      <span class="week-selector__label">
                        Week ${week}
                        ${
                          week === 1
                            ? '<span id="week-1-date-label" class="week-selector__date-label"></span>'
                            : ""
                        }
                      </span>
                      ${week > 2 ? '<span class="week-selector__hint">(optional)</span>' : ""}
                    </div>
                    <div class="bin-selector">
                      ${binTypes
                        .map(
                          (bin) => `
                        <label class="bin-option bin-option--${bin}">
                          <input 
                            type="checkbox" 
                            name="week${week}Bins" 
                            value="${bin}" 
                            class="bin-option__input"
                            data-week="${week}"
                            data-bin="${bin}"
                            ${getWeekBins(week).includes(bin) ? "checked" : ""}
                          />
                          <span class="bin-option__box">
                            <span class="bin-option__icon" style="color: ${BIN_INFO[bin].color}">
                              ${getBinIcon(bin)}
                            </span>
                            <span class="bin-option__name">${
                              BIN_INFO[bin].name.split(" ")[0]
                            }</span>
                          </span>
                        </label>
                      `
                        )
                        .join("")}
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>
              
              <div class="form-info">
                <p><strong>Tip:</strong> When you select bins for Week 1, Week 3 will auto-fill with the same pattern (and Week 2 fills Week 4). You can change them if your council has a different pattern.</p>
              </div>
              
              <div class="form-actions">
                <button type="submit" class="btn btn--${
                  isVerificationMode ? "accent" : "primary"
                } btn--large btn--full" ${loading ? "disabled" : ""}>
                  ${
                    loading
                      ? isVerificationMode
                        ? "Verifying..."
                        : "Submitting..."
                      : isVerificationMode
                      ? "✓ Verify Schedule"
                      : "Submit Schedule"
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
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

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
