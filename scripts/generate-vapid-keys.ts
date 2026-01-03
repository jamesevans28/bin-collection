/**
 * Generate VAPID keys for Web Push notifications
 * Run: npx tsx scripts/generate-vapid-keys.ts
 */

import webpush from "web-push";

const vapidKeys = webpush.generateVAPIDKeys();

console.log("Generated VAPID Keys");
console.log("=".repeat(50));
console.log();
console.log("Add these to your .env file:");
console.log();
console.log(`VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`);
console.log();
console.log("=".repeat(50));
console.log();
console.log("The PUBLIC key is sent to the browser for push subscription.");
console.log("The PRIVATE key must be kept secret on your server.");
