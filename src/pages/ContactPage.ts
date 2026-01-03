import { icons } from "../lib/icons.js";

export function ContactPage(): string {
  return `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <a href="/" class="back-link" data-nav>
            ${icons.arrowLeft}
            <span>Back to Home</span>
          </a>
          <h1 class="page-title">Contact Us</h1>
          <p class="page-subtitle">
            Have feedback, found a bug, or want to suggest a feature? We'd love to hear from you.
          </p>
        </div>
        
        <div class="contact-grid">
          <div class="contact-form-wrapper">
            <form id="contact-form" class="contact-form">
              <div class="form-group">
                <label for="contact-name" class="form-label">Name (optional)</label>
                <input 
                  type="text" 
                  id="contact-name" 
                  name="name" 
                  class="form-input"
                  placeholder="Your name"
                  autocomplete="name"
                />
              </div>
              
              <div class="form-group">
                <label for="contact-email" class="form-label">Email (optional)</label>
                <input 
                  type="email" 
                  id="contact-email" 
                  name="email" 
                  class="form-input"
                  placeholder="your@email.com"
                  autocomplete="email"
                />
                <p class="form-hint">Only needed if you'd like a response</p>
              </div>
              
              <div class="form-group">
                <label for="contact-type" class="form-label">Type of feedback</label>
                <select id="contact-type" name="type" class="form-select">
                  <option value="feedback">General Feedback</option>
                  <option value="bug">Bug Report</option>
                  <option value="feature">Feature Request</option>
                  <option value="data">Data Correction</option>
                  <option value="other">Other</option>
                </select>
              </div>
              
              <div class="form-group">
                <label for="contact-message" class="form-label">Message *</label>
                <textarea 
                  id="contact-message" 
                  name="message" 
                  class="form-textarea"
                  rows="6"
                  required
                  minlength="10"
                  placeholder="Tell us what's on your mind..."
                ></textarea>
              </div>
              
              <button type="submit" class="btn btn--primary btn--full">
                ${icons.messageCircle}
                Send Feedback
              </button>
              
              <div id="contact-success" class="form-success" style="display: none;">
                <div class="success-icon">${icons.checkCircle}</div>
                <h3>Thanks for your feedback!</h3>
                <p>We appreciate you taking the time to help us improve Bin Reminder.</p>
              </div>
              
              <div id="contact-error" class="form-error" style="display: none;">
                <p>Something went wrong. Please try again later.</p>
              </div>
            </form>
          </div>
          
          <div class="contact-info">
            <div class="info-card">
              <h3>Other Ways to Help</h3>
              <ul>
                <li>
                  <strong>Report incorrect data:</strong> Use the report button on any collection schedule page
                </li>
                <li>
                  <strong>Add your street:</strong> If your street isn't in our system, you can add it when searching
                </li>
                <li>
                  <strong>Verify data:</strong> Confirming existing schedules helps improve accuracy
                </li>
                <li>
                  <strong>Share with neighbors:</strong> More users means better data for everyone
                </li>
              </ul>
            </div>
            
            <div class="info-card">
              <h3>Response Times</h3>
              <p>
                This is a community project maintained in spare time. We'll do our best to respond 
                to feedback promptly, but please allow a few days for a response.
              </p>
              <p>
                For urgent council-related issues, please contact your local council directly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// Attach event listener for form submission
export function attachContactFormListener(): void {
  const form = document.getElementById("contact-form") as HTMLFormElement | null;
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
    const successEl = document.getElementById("contact-success");
    const errorEl = document.getElementById("contact-error");

    // Reset states
    if (successEl) successEl.style.display = "none";
    if (errorEl) errorEl.style.display = "none";

    // Get form data
    const formData = new FormData(form);
    const data = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      type: formData.get("type") as string,
      message: formData.get("message") as string,
    };

    // Validate
    if (!data.message || data.message.trim().length < 10) {
      alert("Please enter a message with at least 10 characters.");
      return;
    }

    // Show loading state
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner"></span> Sending...`;

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        // Hide form, show success
        form.style.display = "none";
        if (successEl) successEl.style.display = "block";
      } else {
        throw new Error(result.error || "Failed to submit");
      }
    } catch (error) {
      console.error("Feedback submission error:", error);
      if (errorEl) errorEl.style.display = "block";
      submitBtn.disabled = false;
      submitBtn.innerHTML = `${icons.messageCircle} Send Feedback`;
    }
  });
}
