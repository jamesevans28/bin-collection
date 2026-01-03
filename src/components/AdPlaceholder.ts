type AdSize = "leaderboard" | "rectangle" | "sidebar";

export function AdPlaceholder(size: AdSize = "rectangle"): string {
  const sizeClasses: Record<AdSize, string> = {
    leaderboard: "ad-placeholder--leaderboard",
    rectangle: "ad-placeholder--rectangle",
    sidebar: "ad-placeholder--sidebar",
  };

  const sizeLabels: Record<AdSize, string> = {
    leaderboard: "728×90 Leaderboard",
    rectangle: "300×250 Rectangle",
    sidebar: "300×600 Sidebar",
  };

  return `
    <div class="ad-container">
      <div class="ad-placeholder ${sizeClasses[size]}">
        <span>Ad Space: ${sizeLabels[size]}</span>
      </div>
    </div>
  `;
}

export function AdLeaderboard(): string {
  return AdPlaceholder("leaderboard");
}

export function AdRectangle(): string {
  return AdPlaceholder("rectangle");
}

export function AdSidebar(): string {
  return AdPlaceholder("sidebar");
}
