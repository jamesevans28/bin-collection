type NotificationType = "success" | "error" | "info";

export class NotificationBanner {
  private element: HTMLElement | null = null;
  private hideTimeout: number | null = null;

  mount(): void {
    // Remove existing if present
    const existing = document.getElementById("notification-banner");
    if (existing) {
      existing.remove();
    }

    // Create new element
    this.element = document.createElement("div");
    this.element.id = "notification-banner";
    this.element.className = "notification-banner";
    this.element.setAttribute("role", "alert");
    this.element.setAttribute("aria-live", "polite");
    document.body.appendChild(this.element);
  }

  show(message: string, type: NotificationType = "info", duration = 4000): void {
    if (!this.element) {
      this.mount();
    }

    // Clear any existing timeout
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
    }

    // Update content and style
    this.element!.textContent = message;
    this.element!.className = `notification-banner notification-banner--${type} notification-banner--visible`;

    // Auto-hide after duration
    this.hideTimeout = window.setTimeout(() => {
      this.hide();
    }, duration);
  }

  hide(): void {
    if (this.element) {
      this.element.classList.remove("notification-banner--visible");
    }
  }
}
