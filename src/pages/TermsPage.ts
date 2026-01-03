import { icons } from "../lib/icons.js";

export function TermsPage(): string {
  return `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <a href="/" class="back-link" data-nav>
            ${icons.arrowLeft}
            <span>Back to Home</span>
          </a>
          <h1 class="page-title">Terms of Service</h1>
          <p class="page-meta">Last updated: ${new Date().toLocaleDateString("en-AU", {
            month: "long",
            year: "numeric",
          })}</p>
        </div>
        
        <div class="legal-content">
          <section class="legal-section">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing or using Bin Reminder ("the Service"), you agree to be bound by these Terms of Service. 
              If you do not agree to these terms, please do not use the Service.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>2. Description of Service</h2>
            <p>
              Bin Reminder is a free, community-powered service that provides bin collection schedule information 
              and reminders for residents across Australia. The Service includes:
            </p>
            <ul>
              <li>Address lookup and collection schedule display</li>
              <li>Push notification reminders</li>
              <li>Calendar export functionality</li>
              <li>Crowdsourced data contribution</li>
            </ul>
          </section>
          
          <section class="legal-section">
            <h2>3. Data Accuracy Disclaimer</h2>
            <p>
              <strong>The collection schedule data displayed on this Service is crowdsourced and provided for 
              informational purposes only.</strong>
            </p>
            <p>
              While we strive for accuracy, we cannot guarantee that the information is correct, complete, 
              or up-to-date. Collection schedules may change due to:
            </p>
            <ul>
              <li>Council schedule changes</li>
              <li>Public holidays</li>
              <li>Severe weather events</li>
              <li>Other unforeseen circumstances</li>
            </ul>
            <p>
              Always verify important collection dates with your local council. We are not liable for any 
              missed collections resulting from reliance on this Service.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>4. User Contributions</h2>
            <p>
              By contributing collection schedule data to the Service, you:
            </p>
            <ul>
              <li>Confirm that the information is accurate to the best of your knowledge</li>
              <li>Grant us a non-exclusive, royalty-free license to use, display, and share this data</li>
              <li>Agree not to submit false, misleading, or malicious information</li>
            </ul>
          </section>
          
          <section class="legal-section">
            <h2>5. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Use the Service for any unlawful purpose</li>
              <li>Attempt to gain unauthorized access to our systems</li>
              <li>Interfere with or disrupt the Service</li>
              <li>Submit automated requests without our permission</li>
              <li>Scrape or harvest data from the Service for commercial purposes</li>
            </ul>
          </section>
          
          <section class="legal-section">
            <h2>6. Limitation of Liability</h2>
            <p>
              The Service is provided "as is" without warranties of any kind. To the maximum extent permitted 
              by law, we disclaim all warranties, express or implied, including but not limited to implied 
              warranties of merchantability and fitness for a particular purpose.
            </p>
            <p>
              We shall not be liable for any indirect, incidental, special, consequential, or punitive damages 
              resulting from your use of or inability to use the Service.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>7. Changes to Terms</h2>
            <p>
              We reserve the right to modify these terms at any time. Changes will be effective immediately 
              upon posting to the Service. Your continued use of the Service after changes constitutes 
              acceptance of the modified terms.
            </p>
          </section>
          
          <section class="legal-section">
            <h2>8. Contact</h2>
            <p>
              If you have questions about these Terms, please <a href="/contact" data-nav>contact us</a>.
            </p>
          </section>
        </div>
      </div>
    </section>
  `;
}
