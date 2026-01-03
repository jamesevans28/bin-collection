import "./styles/redesign.css";
import { App } from "./app";
import { registerServiceWorker } from "./lib/service-worker";

// Initialize the app
const app = new App();
app.mount("#app");

// Register service worker for PWA and push notifications
registerServiceWorker();

// Handle install prompt for PWA
let deferredPrompt: any;

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;

  // Show install button if available
  const installButton = document.getElementById("install-button");
  if (installButton) {
    installButton.style.display = "block";
    installButton.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`Install prompt outcome: ${outcome}`);
        deferredPrompt = null;
        installButton.style.display = "none";
      }
    });
  }
});

// Track app installed
window.addEventListener("appinstalled", () => {
  console.log("PWA installed");
  deferredPrompt = null;
});
