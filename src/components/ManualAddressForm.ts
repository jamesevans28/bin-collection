import { icons } from "../lib/icons.js";

interface ManualAddressFormProps {
  loading?: boolean;
  error?: string | null;
}

export function ManualAddressForm({
  loading = false,
  error = null,
}: ManualAddressFormProps): string {
  return `
    <section class="search-section">
      <div class="container">
        <div class="manual-address-card">
          <div class="manual-address-card__header">
            <h2>${icons.mapPin} Add Your Address</h2>
            <p>Enter your address details to set up your bin collection reminders.</p>
          </div>

          ${error ? `<div class="alert alert--error">${escapeHtml(error)}</div>` : ""}

          <form id="manual-address-form" class="manual-address-form">
            <div class="form-row">
              <div class="form-group" style="flex: 0 0 30%;">
                <label for="manual-street-number" class="form-label">
                  Street Number <span class="required">*</span>
                </label>
                <input
                  type="text"
                  id="manual-street-number"
                  name="streetNumber"
                  class="form-input"
                  placeholder="123"
                  required
                  autocomplete="off"
                />
              </div>

              <div class="form-group" style="flex: 1;">
                <label for="manual-street-name" class="form-label">
                  Street Name <span class="required">*</span>
                </label>
                <input
                  type="text"
                  id="manual-street-name"
                  name="streetName"
                  class="form-input"
                  placeholder="Smith Street"
                  required
                  autocomplete="off"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="manual-suburb" class="form-label">
                  Suburb <span class="required">*</span>
                </label>
                <input
                  type="text"
                  id="manual-suburb"
                  name="suburb"
                  class="form-input"
                  placeholder="Brunswick"
                  required
                  autocomplete="off"
                />
              </div>

              <div class="form-group">
                <label for="manual-postcode" class="form-label">
                  Postcode <span class="required">*</span>
                </label>
                <input
                  type="text"
                  id="manual-postcode"
                  name="postcode"
                  class="form-input"
                  placeholder="3056"
                  required
                  pattern="[0-9]{4}"
                  maxlength="4"
                  autocomplete="off"
                />
              </div>

              <div class="form-group">
                <label for="manual-state" class="form-label">
                  State <span class="required">*</span>
                </label>
                <select
                  id="manual-state"
                  name="state"
                  class="form-input"
                  required
                >
                  <option value="">Select...</option>
                  <option value="NSW">NSW</option>
                  <option value="VIC">VIC</option>
                  <option value="QLD">QLD</option>
                  <option value="SA">SA</option>
                  <option value="WA">WA</option>
                  <option value="TAS">TAS</option>
                  <option value="NT">NT</option>
                  <option value="ACT">ACT</option>
                </select>
              </div>
            </div>

            <div class="form-actions">
              <button
                type="button"
                id="cancel-manual-address"
                class="btn btn--secondary"
                ${loading ? "disabled" : ""}
              >
                ${icons.arrowLeft} Back to Search
              </button>
              <button
                type="submit"
                class="btn btn--primary"
                ${loading ? "disabled" : ""}
              >
                ${loading ? "Processing..." : `${icons.check} Continue`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `;
}

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
