export function Header(): string {
  return `
    <header class="header">
      <div class="container header__inner">
        <a href="/" class="header__logo" data-nav>
          <svg class="header__logo-icon" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="8" y="12" width="24" height="24" rx="3" fill="#1a4d2e"/>
            <rect x="12" y="6" width="16" height="6" rx="2" fill="#2d6a4f"/>
            <path d="M14 18v12M20 18v12M26 18v12" stroke="white" stroke-width="2" stroke-linecap="round"/>
            <circle cx="30" cy="10" r="8" fill="#f59e0b"/>
            <path d="M30 6v4M30 12v1" stroke="white" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <span class="header__logo-text">BinReminder</span>
        </a>
        <nav class="header__nav">
          <a href="/" class="header__nav-link" data-nav>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
            <span>Home</span>
          </a>
          <a href="/how-it-works" class="header__nav-link" data-nav>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
            <span>How It Works</span>
          </a>
          <a href="/contact" class="header__nav-link" data-nav>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
            <span>Contact</span>
          </a>
        </nav>
      </div>
    </header>
  `;
}
