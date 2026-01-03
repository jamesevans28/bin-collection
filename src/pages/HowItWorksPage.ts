import { icons } from "../lib/icons.js";

export function HowItWorksPage(): string {
  const steps = [
    {
      icon: icons.search,
      title: "Search Your Address",
      description:
        "Enter your street address to find your bin collection schedule. We use OpenStreetMap to geocode addresses across Australia.",
    },
    {
      icon: icons.users,
      title: "Community Powered Data",
      description:
        "Collection schedules are contributed by residents like you. When you first search for your street, you may be asked to add your schedule.",
    },
    {
      icon: icons.checkCircle,
      title: "Verify & Confirm",
      description:
        "Multiple residents verifying the same data helps ensure accuracy. The more verifications, the more reliable the schedule.",
    },
    {
      icon: icons.bell,
      title: "Get Reminders",
      description:
        "Enable push notifications to receive reminders the evening before or morning of your collection day. Never miss a bin day again!",
    },
    {
      icon: icons.calendar,
      title: "Sync Your Calendar",
      description:
        "Download an .ics file to import your bin schedule into Google Calendar, Apple Calendar, Outlook, or any other calendar app.",
    },
    {
      icon: icons.share,
      title: "Share with Neighbors",
      description:
        "Help your community by sharing the schedule link with neighbors, family, and housemates via WhatsApp or a direct link.",
    },
  ];

  return `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <a href="/" class="back-link" data-nav>
            ${icons.arrowLeft}
            <span>Back to Home</span>
          </a>
          <h1 class="page-title">How It Works</h1>
          <p class="page-subtitle">
            Bin Reminder is a community-powered service that helps Australians never miss their bin collection day.
          </p>
        </div>
        
        <div class="how-it-works">
          ${steps
            .map(
              (step, index) => `
            <div class="how-it-works__step">
              <div class="how-it-works__number">${index + 1}</div>
              <div class="how-it-works__icon">${step.icon}</div>
              <h3 class="how-it-works__title">${step.title}</h3>
              <p class="how-it-works__description">${step.description}</p>
            </div>
          `
            )
            .join("")}
        </div>
        
        <div class="info-card">
          <h3>About Our Data</h3>
          <p>
            Unlike services that rely on council APIs (which often don't exist or are unreliable), 
            Bin Reminder is built on crowdsourced data from real residents. This approach allows us to:
          </p>
          <ul>
            <li>Cover any council in Australia, not just those with APIs</li>
            <li>Handle the complexity of different collection zones within the same street</li>
            <li>Support various bin rotation patterns (2-week, 4-week, etc.)</li>
            <li>Quickly adapt when councils change collection schedules</li>
          </ul>
          <p>
            <strong>Privacy First:</strong> We don't require registration or collect personal information. 
            Your address data is only used to show relevant collection schedules.
          </p>
        </div>
        
        <div class="cta-section">
          <h3>Ready to get started?</h3>
          <p>Search for your address and never miss a bin day again.</p>
          <a href="/" class="btn btn--primary" data-nav>
            ${icons.search}
            Find My Bin Day
          </a>
        </div>
      </div>
    </section>
  `;
}
