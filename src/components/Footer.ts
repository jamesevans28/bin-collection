export function Footer(): string {
  const currentYear = new Date().getFullYear();

  return `
    <footer class="footer">
      <div class="container">
        <div class="footer__inner">
          <div class="footer__brand">
            <div class="footer__logo">
              <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="8" y="12" width="24" height="24" rx="3" fill="#2d6a4f"/>
                <rect x="12" y="6" width="16" height="6" rx="2" fill="#40916c"/>
                <path d="M14 18v12M20 18v12M26 18v12" stroke="white" stroke-width="2" stroke-linecap="round"/>
              </svg>
              BinReminder
            </div>
            <p class="footer__tagline">Never miss your bin collection day. Community-powered bin collection reminders for anywhere in Australia.</p>
          </div>
          <div>
            <div class="footer__nav-title">Navigation</div>
            <ul class="footer__nav-list">
              <li><a href="/" class="footer__nav-link" data-nav>Home</a></li>
              <li><a href="/how-it-works" class="footer__nav-link" data-nav>How It Works</a></li>
              <li><a href="/notifications" class="footer__nav-link" data-nav>My Reminders</a></li>
              <li><a href="/contact" class="footer__nav-link" data-nav>Contact</a></li>
            </ul>
          </div>
          <div>
            <div class="footer__nav-title">Legal</div>
            <ul class="footer__nav-list">
              <li><a href="/privacy" class="footer__nav-link" data-nav>Privacy Policy</a></li>
              <li><a href="/terms" class="footer__nav-link" data-nav>Terms of Service</a></li>
            </ul>
          </div>
        </div>
        <div class="footer__bottom">
          <p class="footer__copyright">© ${currentYear} BinReminder. All rights reserved.</p>
          <p class="footer__copyright">Collection data is community-sourced and provided for informational purposes only.</p>
        </div>
      </div>
    </footer>
  `;
}
