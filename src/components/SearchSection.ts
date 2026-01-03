import type { SearchResultAddress } from "../lib/store.js";

interface SearchSectionProps {
  query: string;
  results: SearchResultAddress[];
  loading: boolean;
  error: string | null;
}

export function SearchSection({ query, results, loading, error }: SearchSectionProps): string {
  return `
    <div class="search-card search-card--hero">
      <div class="search-card__body">
        <div class="search-input-group">
          <div class="search-input-wrapper">
            <span class="search-input-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </span>
            <input 
              type="text" 
              id="address-search"
              class="search-input"
              placeholder="Enter your address (e.g. 123 Smith Street, Brunswick)"
              value="${escapeHtml(query)}"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
            />
          </div>
          <button 
            type="button" 
            id="search-button"
            class="search-btn"
            ${loading ? "disabled" : ""}
          >
            ${loading ? "Searching..." : "Search"}
          </button>
        </div>
        
        <div class="search-box__results-container">
          ${renderResults(results, loading, error)}
        </div>
      </div>
    </div>
  `;
}

function renderResults(
  results: SearchResultAddress[],
  loading: boolean,
  error: string | null
): string {
  if (loading) {
    return `
      <div class="search-results">
        <div class="search-loading">
          <div class="spinner"></div>
          <span>Searching addresses...</span>
        </div>
      </div>
    `;
  }

  if (error) {
    return `
      <div class="search-results">
        <div class="search-empty">
          <p class="search-empty__text">${escapeHtml(error)}</p>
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

  if (results.length === 0) {
    return "";
  }

  return `
    <div class="search-results">
      <div class="search-results__list">
        ${results
          .map((address) => {
            return `
            <div class="search-result" 
                 data-address='${escapeAttr(JSON.stringify(address))}' 
                 role="button" 
                 tabindex="0">
              <div class="search-result__content">
                <span class="search-result__address">${escapeHtml(address.fullAddress)}</span>
                <span class="search-result__meta">
                  ${escapeHtml(address.suburb)}, ${escapeHtml(address.state)} ${escapeHtml(
              address.postcode
            )}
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

function escapeHtml(text: string): string {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function escapeAttr(text: string): string {
  return text.replace(/'/g, "&#39;").replace(/"/g, "&quot;");
}
