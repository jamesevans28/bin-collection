export function Features(): string {
  const features = [
    {
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
      </svg>`,
      title: "Never Miss a Collection",
      description:
        "Get push notifications the evening before or morning of your bin collection day.",
    },
    {
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
        <line x1="12" y1="18" x2="12.01" y2="18"></line>
      </svg>`,
      title: "Works on Any Device",
      description:
        "Access your schedule anywhere. Install as an app on your phone for quick access.",
    },
    {
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="16" y1="2" x2="16" y2="6"></line>
        <line x1="8" y1="2" x2="8" y2="6"></line>
        <line x1="3" y1="10" x2="21" y2="10"></line>
      </svg>`,
      title: "Calendar Sync",
      description:
        "Export your collection schedule to Google Calendar, Outlook, or any calendar app.",
    },
    {
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
        <circle cx="9" cy="7" r="4"></circle>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
      </svg>`,
      title: "Share with Family",
      description: "Easily share your bin schedule via WhatsApp, email, or a simple link.",
    },
    {
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="23 4 23 10 17 10"></polyline>
        <polyline points="1 20 1 14 7 14"></polyline>
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
      </svg>`,
      title: "Know Your Bins",
      description: "Clear visual indicators show exactly which bins to put out each week.",
    },
    {
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>`,
      title: "Community Powered",
      description: "Collection data is contributed by residents like you. Help your neighbors!",
    },
  ];

  return `
    <section id="features" class="features">
      <div class="container">
        <h2 class="features__title">Why Use Bin Reminder?</h2>
        <p class="features__subtitle">Simple, reliable bin collection reminders for your household</p>
        <div class="features__grid">
          ${features
            .map(
              (feature) => `
            <div class="feature-card">
              <div class="feature-card__icon">${feature.icon}</div>
              <h3 class="feature-card__title">${feature.title}</h3>
              <p class="feature-card__text">${feature.description}</p>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
}
