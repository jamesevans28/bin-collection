import { icons } from "../lib/icons.js";

export function PrivacyPage(): string {
  return `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <a href="/" class="back-link" data-nav>
            ${icons.arrowLeft}
            <span>Back to Home</span>
          </a>
          <h1 class="page-title">Privacy Policy</h1>
          <p class="page-meta">Last updated: ${new Date().toLocaleDateString("en-AU", {
            month: "long",
            year: "numeric",
          })}</p>
        </div>
        
        <div class="legal-content">
          <section class="legal-section">
            <h2>Overview</h2>
            <p>
              Bin Reminder is committed to protecting your privacy. This policy explains how we collect, 
              use, and protect your information when you use our service.
            </p>
            <p>
              <strong>In short:</strong> We collect minimal data, don't require registration, 
              and never sell your information.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>Information We Collect</h2>
            
            <h3>Address Searches</h3>
            <p>
              When you search for an address, we use OpenStreetMap's Nominatim service to geocode your query. 
              We don't store your search queries or link them to any personal identifier.
            </p>
            
            <h3>Push Notification Subscriptions</h3>
            <p>
              If you enable push notifications, we store:
            </p>
            <ul>
              <li>A subscription endpoint URL (provided by your browser)</li>
              <li>Encryption keys for secure delivery</li>
              <li>Your reminder preferences (time of day)</li>
              <li>The street collection ID you subscribed to</li>
            </ul>
            <p>
              This data is used solely to send you bin collection reminders. We don't collect your name, 
              email, phone number, or any other personal information for notifications.
            </p>
            
            <h3>Contributed Collection Data</h3>
            <p>
              When you contribute collection schedule information, we store:
            </p>
            <ul>
              <li>Street name, suburb, and postcode</li>
              <li>Collection day and bin types</li>
              <li>A hashed identifier based on your IP address (for spam prevention)</li>
            </ul>
            <p>
              We don't store your full IP address or any personally identifiable information with contributions.
            </p>
            
            <h3>Feedback & Contact</h3>
            <p>
              If you submit feedback via our contact form, we collect your name and email (if provided) 
              along with your message. This information is only used to respond to your inquiry.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>How We Use Your Information</h2>
            <p>We use the information we collect to:</p>
            <ul>
              <li>Display relevant bin collection schedules</li>
              <li>Send push notification reminders you've opted into</li>
              <li>Improve the accuracy of our crowdsourced data</li>
              <li>Respond to feedback and support requests</li>
              <li>Prevent spam and abuse of the service</li>
            </ul>
          </section>
          
          <section class="legal-section">
            <h2>Data Sharing</h2>
            <p>
              <strong>We do not sell, rent, or share your personal information with third parties.</strong>
            </p>
            <p>
              The only exception is our use of OpenStreetMap's Nominatim service for address geocoding, 
              which is subject to their own privacy policy.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>Data Storage & Security</h2>
            <p>
              Our data is stored on secure servers using industry-standard encryption. 
              Push notification subscriptions use Web Push Protocol encryption, meaning we cannot 
              read the content of notifications after they're sent.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>Your Rights</h2>
            <p>You can:</p>
            <ul>
              <li><strong>Unsubscribe from notifications</strong> at any time through your browser settings</li>
              <li><strong>Request deletion</strong> of any contributed data by contacting us</li>
              <li><strong>Clear local data</strong> by clearing your browser's site data for this website</li>
            </ul>
          </section>
          
          <section class="legal-section">
            <h2>Cookies & Local Storage</h2>
            <p>
              We use browser local storage to remember your preferences (like the last address you viewed). 
              We don't use tracking cookies or third-party analytics.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>Children's Privacy</h2>
            <p>
              Our service is not directed at children under 13. We don't knowingly collect information 
              from children.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>Changes to This Policy</h2>
            <p>
              We may update this privacy policy from time to time. Changes will be posted on this page 
              with an updated revision date.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>Contact Us</h2>
            <p>
              If you have questions about this privacy policy or want to exercise your data rights, 
              please <a href="/contact" data-nav>contact us</a>.
            </p>
          </section>
        </div>
      </div>
    </section>
  `;
}
